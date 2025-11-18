import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { createChatCompletion, checkMessageSafety } from '@/lib/ai'
import { TRPCError } from '@trpc/server'

export const chatRouter = createTRPCRouter({
  // セッション一覧取得
  getSessions: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return ctx.prisma.chatSession.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    })
  }),

  // セッション作成
  createSession: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return ctx.prisma.chatSession.create({
      data: {
        userId: user.id,
        title: '新しいチャット',
      },
    })
  }),

  // メッセージ取得
  getMessages: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const session = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: user.id,
        },
      })

      if (!session) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.chatMessage.findMany({
        where: { sessionId: input.sessionId },
        orderBy: { createdAt: 'asc' },
      })
    }),

  // メッセージ送信
  sendMessage: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        content: z.string().min(1).max(5000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { subscription: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // アクセス権チェック
      const isTrialActive = user.trialEndsAt && user.trialEndsAt > new Date()
      const hasActiveSubscription = user.subscription?.status === 'active'

      if (!isTrialActive && !hasActiveSubscription) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'サブスクリプションが必要です',
        })
      }

      // トライアルユーザーのメッセージ制限チェック
      if (isTrialActive && !hasActiveSubscription) {
        if (user.messageCount >= 50) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'トライアル期間のメッセージ制限に達しました',
          })
        }
      }

      // セッション確認
      const session = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: user.id,
        },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 20, // 最新20件のコンテキスト
          },
        },
      })

      if (!session) throw new TRPCError({ code: 'NOT_FOUND' })

      // ユーザーメッセージを保存
      const userMessage = await ctx.prisma.chatMessage.create({
        data: {
          sessionId: input.sessionId,
          role: 'user',
          content: input.content,
        },
      })

      // 安全性チェック
      const safetyCheck = await checkMessageSafety(input.content)
      if (!safetyCheck.isSafe || safetyCheck.riskLevel === 'high' || safetyCheck.riskLevel === 'critical') {
        // SafetyFlagを作成
        await ctx.prisma.safetyFlag.create({
          data: {
            userId: user.id,
            messageId: userMessage.id,
            riskLevel: safetyCheck.riskLevel,
            category: safetyCheck.category || 'unknown',
            content: input.content,
          },
        })
      }

      // AI応答生成
      const conversationHistory = session.messages.map(m => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
      }))

      conversationHistory.push({
        role: 'user',
        content: input.content,
      })

      const systemPrompt = {
        role: 'system' as const,
        content: `あなたはCocoon AIのメンタルヘルスサポートアシスタントです。
ユーザーの気持ちに寄り添い、共感的で支持的な対応を心がけてください。
ただし、あなたは医療専門家ではなく、医療行為は提供できません。
深刻な症状や緊急性がある場合は、専門家への相談を勧めてください。`,
      }

      const aiResponse = await createChatCompletion(
        [systemPrompt, ...conversationHistory],
        'openai',
        user.subscription?.plan === 'pro' ? 'gpt-4' : 'gpt-3.5-turbo'
      )

      // AI応答を保存
      const assistantMessage = await ctx.prisma.chatMessage.create({
        data: {
          sessionId: input.sessionId,
          role: 'assistant',
          content: aiResponse.content,
          model: aiResponse.model,
          tokens: aiResponse.tokens,
        },
      })

      // メッセージカウント更新（トライアルユーザーのみ）
      if (isTrialActive && !hasActiveSubscription) {
        await ctx.prisma.user.update({
          where: { id: user.id },
          data: { messageCount: { increment: 1 } },
        })
      }

      // セッションタイトル自動生成（最初のメッセージの場合）
      if (session.messages.length === 0) {
        const title = input.content.substring(0, 50) + (input.content.length > 50 ? '...' : '')
        await ctx.prisma.chatSession.update({
          where: { id: input.sessionId },
          data: { title },
        })
      }

      // セッション更新日時を更新
      await ctx.prisma.chatSession.update({
        where: { id: input.sessionId },
        data: { updatedAt: new Date() },
      })

      return {
        userMessage,
        assistantMessage,
      }
    }),

  // セッション削除
  deleteSession: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const session = await ctx.prisma.chatSession.findFirst({
        where: {
          id: input.sessionId,
          userId: user.id,
        },
      })

      if (!session) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.chatSession.delete({
        where: { id: input.sessionId },
      })
    }),
})
