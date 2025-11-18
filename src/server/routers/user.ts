import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'

export const userRouter = createTRPCRouter({
  // 現在のユーザー情報取得
  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
      include: {
        subscription: true,
      },
    })

    if (!user) {
      throw new Error('User not found')
    }

    // トライアル状態チェック
    const isTrialActive = user.trialEndsAt && user.trialEndsAt > new Date()
    const hasActiveSubscription = user.subscription?.status === 'active'

    return {
      ...user,
      isTrialActive,
      hasActiveSubscription,
      canUseService: isTrialActive || hasActiveSubscription,
    }
  }),

  // プロフィール更新
  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.user.update({
        where: { email: ctx.session.user.email! },
        data: {
          name: input.name,
        },
      })
    }),

  // 利用統計取得
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) {
      throw new Error('User not found')
    }

    const [chatSessionCount, messageCount, journalCount] = await Promise.all([
      ctx.prisma.chatSession.count({
        where: { userId: user.id },
      }),
      ctx.prisma.chatMessage.count({
        where: { session: { userId: user.id } },
      }),
      ctx.prisma.journalEntry.count({
        where: { userId: user.id },
      }),
    ])

    return {
      chatSessionCount,
      messageCount,
      journalCount,
      trialEndsAt: user.trialEndsAt,
      messageLimit: 50, // 無料トライアルのメッセージ制限
      currentMessageCount: user.messageCount,
    }
  }),
})
