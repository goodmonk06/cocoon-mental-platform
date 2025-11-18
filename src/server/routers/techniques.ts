import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'
import { metrics } from '@/lib/metrics'

export const techniquesRouter = createTRPCRouter({
  // 利用可能なテクニック一覧取得
  list: protectedProcedure
    .input(
      z.object({
        category: z.enum(['cbt', 'breathing', 'meditation', 'journaling', 'other']).optional(),
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: any = {}

      if (input.category) where.category = input.category
      if (input.difficulty) where.difficulty = input.difficulty

      return ctx.prisma.therapeuticTechnique.findMany({
        where,
        orderBy: { name: 'asc' },
      })
    }),

  // テクニック詳細取得
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const technique = await ctx.prisma.therapeuticTechnique.findUnique({
        where: { id: input.id },
      })

      if (!technique) throw new TRPCError({ code: 'NOT_FOUND' })

      return technique
    }),

  // テクニックセッション開始
  startSession: protectedProcedure
    .input(
      z.object({
        techniqueId: z.string(),
        plannedDuration: z.number().min(1).max(120).optional(), // minutes
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // テクニックの存在確認
      const technique = await ctx.prisma.therapeuticTechnique.findUnique({
        where: { id: input.techniqueId },
      })

      if (!technique) throw new TRPCError({ code: 'NOT_FOUND', message: 'Technique not found' })

      const session = await ctx.prisma.techniqueSession.create({
        data: {
          userId: user.id,
          techniqueId: input.techniqueId,
          startedAt: new Date(),
          plannedDuration: input.plannedDuration,
        },
      })

      // Record metric
      metrics.incrementCounter('technique.session.started', 1, {
        userId: user.id,
        techniqueId: input.techniqueId,
        category: technique.category,
      })

      return session
    }),

  // テクニックセッション完了
  completeSession: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        notes: z.string().max(1000).optional(),
        rating: z.number().min(1).max(5).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // セッションの所有権確認
      const session = await ctx.prisma.techniqueSession.findFirst({
        where: {
          id: input.sessionId,
          userId: user.id,
        },
        include: { technique: true },
      })

      if (!session) throw new TRPCError({ code: 'NOT_FOUND' })

      const completedAt = new Date()
      const actualDuration = Math.round(
        (completedAt.getTime() - session.startedAt.getTime()) / 60000
      ) // minutes

      const updatedSession = await ctx.prisma.techniqueSession.update({
        where: { id: input.sessionId },
        data: {
          completedAt,
          actualDuration,
          notes: input.notes,
          rating: input.rating,
        },
      })

      // Record metric
      metrics.incrementCounter('technique.session.completed', 1, {
        userId: user.id,
        techniqueId: session.techniqueId,
        category: session.technique.category,
      })

      metrics.recordHistogram('technique.session.duration', actualDuration, {
        techniqueId: session.techniqueId,
      })

      return updatedSession
    }),

  // ユーザーのセッション履歴取得
  getMySessions: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        techniqueId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const where: any = { userId: user.id }
      if (input.techniqueId) where.techniqueId = input.techniqueId

      return ctx.prisma.techniqueSession.findMany({
        where,
        include: { technique: true },
        orderBy: { startedAt: 'desc' },
        take: input.limit,
      })
    }),

  // セッション統計取得
  getStats: protectedProcedure
    .input(
      z.object({
        days: z.number().min(1).max(90).default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const startDate = new Date()
      startDate.setDate(startDate.getDate() - input.days)

      const sessions = await ctx.prisma.techniqueSession.findMany({
        where: {
          userId: user.id,
          startedAt: { gte: startDate },
          completedAt: { not: null },
        },
        include: { technique: true },
      })

      // Calculate statistics
      const totalSessions = sessions.length
      const totalDuration = sessions.reduce((sum, s) => sum + (s.actualDuration || 0), 0)
      const averageRating =
        sessions.filter((s) => s.rating).reduce((sum, s) => sum + (s.rating || 0), 0) /
          sessions.filter((s) => s.rating).length || 0

      // Group by category
      const byCategory: Record<string, number> = {}
      sessions.forEach((s) => {
        byCategory[s.technique.category] = (byCategory[s.technique.category] || 0) + 1
      })

      // Most practiced technique
      const techniqueCounts: Record<string, { count: number; name: string }> = {}
      sessions.forEach((s) => {
        if (!techniqueCounts[s.techniqueId]) {
          techniqueCounts[s.techniqueId] = { count: 0, name: s.technique.name }
        }
        techniqueCounts[s.techniqueId].count++
      })

      const mostPracticed = Object.entries(techniqueCounts).sort((a, b) => b[1].count - a[1].count)[0]

      return {
        totalSessions,
        totalDuration,
        averageDuration: totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0,
        averageRating: Math.round(averageRating * 10) / 10,
        byCategory,
        mostPracticed: mostPracticed
          ? { id: mostPracticed[0], ...mostPracticed[1] }
          : null,
      }
    }),

  // おすすめのテクニック取得（ユーザーの履歴に基づく）
  getRecommendations: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    // Get user's completed sessions
    const completedSessions = await ctx.prisma.techniqueSession.findMany({
      where: {
        userId: user.id,
        completedAt: { not: null },
      },
      include: { technique: true },
    })

    // If user has no history, return beginner techniques
    if (completedSessions.length === 0) {
      return ctx.prisma.therapeuticTechnique.findMany({
        where: { difficulty: 'beginner' },
        take: 5,
        orderBy: { name: 'asc' },
      })
    }

    // Find highest rated category
    const categoryRatings: Record<string, { total: number; count: number }> = {}
    completedSessions.forEach((s) => {
      if (s.rating) {
        if (!categoryRatings[s.technique.category]) {
          categoryRatings[s.technique.category] = { total: 0, count: 0 }
        }
        categoryRatings[s.technique.category].total += s.rating
        categoryRatings[s.technique.category].count++
      }
    })

    const bestCategory = Object.entries(categoryRatings)
      .map(([category, { total, count }]) => ({
        category,
        avgRating: total / count,
      }))
      .sort((a, b) => b.avgRating - a.avgRating)[0]?.category

    // Get techniques from best category that user hasn't tried
    const triedIds = completedSessions.map((s) => s.techniqueId)

    return ctx.prisma.therapeuticTechnique.findMany({
      where: {
        category: bestCategory as any,
        id: { notIn: triedIds },
      },
      take: 5,
      orderBy: { name: 'asc' },
    })
  }),
})
