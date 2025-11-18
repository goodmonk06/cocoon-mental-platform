import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'
import { eventBus } from '@/lib/events'
import { metrics } from '@/lib/metrics'

export const moodCheckInRouter = createTRPCRouter({
  // 気分チェックインを作成
  create: protectedProcedure
    .input(
      z.object({
        mood: z.enum(['happy', 'sad', 'anxious', 'angry', 'calm', 'neutral', 'excited', 'tired']),
        intensity: z.number().min(1).max(10),
        triggers: z.string().optional(),
        activities: z.string().optional(),
        notes: z.string().max(1000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const moodCheckIn = await ctx.prisma.moodCheckIn.create({
        data: {
          userId: user.id,
          mood: input.mood,
          intensity: input.intensity,
          triggers: input.triggers,
          activities: input.activities,
          notes: input.notes,
        },
      })

      // Update user's last active timestamp and streak
      await ctx.prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      })

      // Record metric
      metrics.incrementCounter('mood.checkin.created', 1, {
        userId: user.id,
        mood: input.mood,
      })

      return moodCheckIn
    }),

  // 気分チェックイン一覧取得（日付範囲指定可能）
  list: protectedProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        limit: z.number().min(1).max(100).default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const where: any = { userId: user.id }

      if (input.startDate || input.endDate) {
        where.createdAt = {}
        if (input.startDate) where.createdAt.gte = input.startDate
        if (input.endDate) where.createdAt.lte = input.endDate
      }

      return ctx.prisma.moodCheckIn.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      })
    }),

  // 気分トレンド取得（過去7日、30日など）
  getTrends: protectedProcedure
    .input(
      z.object({
        days: z.number().min(1).max(90).default(7),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const startDate = new Date()
      startDate.setDate(startDate.getDate() - input.days)

      const checkIns = await ctx.prisma.moodCheckIn.findMany({
        where: {
          userId: user.id,
          createdAt: { gte: startDate },
        },
        orderBy: { createdAt: 'asc' },
      })

      // Calculate aggregated statistics
      const moodCounts: Record<string, number> = {}
      let totalIntensity = 0
      let count = 0

      checkIns.forEach((checkIn) => {
        moodCounts[checkIn.mood] = (moodCounts[checkIn.mood] || 0) + 1
        totalIntensity += checkIn.intensity
        count++
      })

      const averageIntensity = count > 0 ? totalIntensity / count : 0
      const mostFrequentMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

      return {
        checkIns,
        stats: {
          totalCheckIns: count,
          averageIntensity: Math.round(averageIntensity * 10) / 10,
          mostFrequentMood,
          moodDistribution: moodCounts,
        },
      }
    }),

  // 今日の気分チェックイン取得
  getToday: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return ctx.prisma.moodCheckIn.findFirst({
      where: {
        userId: user.id,
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }),

  // 気分チェックイン削除
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const checkIn = await ctx.prisma.moodCheckIn.findFirst({
        where: {
          id: input.id,
          userId: user.id,
        },
      })

      if (!checkIn) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.moodCheckIn.delete({
        where: { id: input.id },
      })
    }),
})
