import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { generateJournalSummary } from '@/lib/ai'
import { TRPCError } from '@trpc/server'

export const journalRouter = createTRPCRouter({
  // ジャーナル一覧取得
  getEntries: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.journalEntry.findMany({
        where: { userId: user.id },
        orderBy: { date: 'desc' },
        take: input.limit,
      })
    }),

  // 特定日のジャーナル取得
  getEntry: protectedProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const date = new Date(input.date)

      return ctx.prisma.journalEntry.findUnique({
        where: {
          userId_date: {
            userId: user.id,
            date,
          },
        },
      })
    }),

  // ジャーナル生成（その日の会話から）
  generateEntry: protectedProcedure
    .input(z.object({ date: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const targetDate = input.date ? new Date(input.date) : new Date()
      const startOfDay = new Date(targetDate)
      startOfDay.setHours(0, 0, 0, 0)

      const endOfDay = new Date(targetDate)
      endOfDay.setHours(23, 59, 59, 999)

      // その日のメッセージを取得
      const messages = await ctx.prisma.chatMessage.findMany({
        where: {
          session: {
            userId: user.id,
          },
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        orderBy: { createdAt: 'asc' },
      })

      if (messages.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'この日の会話がありません',
        })
      }

      // AIでサマリー生成
      const { summary, insight } = await generateJournalSummary(messages)

      // ジャーナル保存（既存があれば更新）
      return ctx.prisma.journalEntry.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date: targetDate,
          },
        },
        create: {
          userId: user.id,
          date: targetDate,
          summary,
          insight,
        },
        update: {
          summary,
          insight,
          updatedAt: new Date(),
        },
      })
    }),

  // ムード更新
  updateMood: protectedProcedure
    .input(
      z.object({
        date: z.string(),
        mood: z.enum(['happy', 'neutral', 'sad', 'anxious', 'stressed']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const date = new Date(input.date)

      return ctx.prisma.journalEntry.update({
        where: {
          userId_date: {
            userId: user.id,
            date,
          },
        },
        data: {
          mood: input.mood,
        },
      })
    }),
})
