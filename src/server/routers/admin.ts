import { z } from 'zod'
import { createTRPCRouter, adminProcedure } from '../trpc'

export const adminRouter = createTRPCRouter({
  // ダッシュボード統計
  getStats: adminProcedure.query(async ({ ctx }) => {
    const [
      totalUsers,
      activeSubscriptions,
      totalSessions,
      totalMessages,
      pendingSafetyFlags,
    ] = await Promise.all([
      ctx.prisma.user.count(),
      ctx.prisma.subscription.count({
        where: { status: 'active' },
      }),
      ctx.prisma.chatSession.count(),
      ctx.prisma.chatMessage.count(),
      ctx.prisma.safetyFlag.count({
        where: { reviewed: false },
      }),
    ])

    // 過去30日のアクティブユーザー
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const mau = await ctx.prisma.user.count({
      where: {
        chatSessions: {
          some: {
            updatedAt: {
              gte: thirtyDaysAgo,
            },
          },
        },
      },
    })

    // 今日の統計
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [todayMessages, todayNewUsers] = await Promise.all([
      ctx.prisma.chatMessage.count({
        where: {
          createdAt: {
            gte: today,
          },
        },
      }),
      ctx.prisma.user.count({
        where: {
          createdAt: {
            gte: today,
          },
        },
      }),
    ])

    return {
      totalUsers,
      activeSubscriptions,
      totalSessions,
      totalMessages,
      pendingSafetyFlags,
      mau,
      todayMessages,
      todayNewUsers,
    }
  }),

  // SafetyFlag一覧
  getSafetyFlags: adminProcedure
    .input(
      z.object({
        reviewed: z.boolean().optional(),
        riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: any = {}
      if (input.reviewed !== undefined) {
        where.reviewed = input.reviewed
      }
      if (input.riskLevel) {
        where.riskLevel = input.riskLevel
      }

      const [flags, total] = await Promise.all([
        ctx.prisma.safetyFlag.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
            message: {
              select: {
                id: true,
                content: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
          skip: input.offset,
        }),
        ctx.prisma.safetyFlag.count({ where }),
      ])

      return {
        flags,
        total,
      }
    }),

  // SafetyFlagをレビュー
  reviewSafetyFlag: adminProcedure
    .input(
      z.object({
        id: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.safetyFlag.update({
        where: { id: input.id },
        data: {
          reviewed: true,
          reviewedBy: ctx.adminUser.id,
          reviewedAt: new Date(),
          notes: input.notes,
        },
      })
    }),

  // ユーザー一覧
  getUsers: adminProcedure
    .input(
      z.object({
        search: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: any = {}
      if (input.search) {
        where.OR = [
          { email: { contains: input.search, mode: 'insensitive' } },
          { name: { contains: input.search, mode: 'insensitive' } },
        ]
      }

      const [users, total] = await Promise.all([
        ctx.prisma.user.findMany({
          where,
          include: {
            subscription: true,
            _count: {
              select: {
                chatSessions: true,
                safetyFlags: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
          skip: input.offset,
        }),
        ctx.prisma.user.count({ where }),
      ])

      return {
        users,
        total,
      }
    }),

  // ユーザー詳細
  getUserDetail: adminProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { id: input.userId },
        include: {
          subscription: true,
          chatSessions: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
          safetyFlags: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
          _count: {
            select: {
              chatSessions: true,
              journalEntries: true,
              plans: true,
              safetyFlags: true,
            },
          },
        },
      })

      return user
    }),

  // 日次統計
  getDailyStats: adminProcedure
    .input(
      z.object({
        days: z.number().min(1).max(90).default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - input.days)

      return ctx.prisma.dailyStats.findMany({
        where: {
          date: {
            gte: startDate,
          },
        },
        orderBy: { date: 'asc' },
      })
    }),
})
