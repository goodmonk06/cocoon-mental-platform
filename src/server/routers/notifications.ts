import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

export const notificationsRouter = createTRPCRouter({
  // 通知一覧取得
  list: protectedProcedure
    .input(
      z.object({
        unreadOnly: z.boolean().default(false),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const where: any = { userId: user.id }
      if (input.unreadOnly) where.readAt = null

      return ctx.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      })
    }),

  // 未読通知数取得
  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return ctx.prisma.notification.count({
      where: {
        userId: user.id,
        readAt: null,
      },
    })
  }),

  // 通知を既読にする
  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const notification = await ctx.prisma.notification.findFirst({
        where: {
          id: input.id,
          userId: user.id,
        },
      })

      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.notification.update({
        where: { id: input.id },
        data: { readAt: new Date() },
      })
    }),

  // すべての通知を既読にする
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return ctx.prisma.notification.updateMany({
      where: {
        userId: user.id,
        readAt: null,
      },
      data: { readAt: new Date() },
    })
  }),

  // 通知削除
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const notification = await ctx.prisma.notification.findFirst({
        where: {
          id: input.id,
          userId: user.id,
        },
      })

      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.notification.delete({
        where: { id: input.id },
      })
    }),

  // すべての既読通知を削除
  deleteAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return ctx.prisma.notification.deleteMany({
      where: {
        userId: user.id,
        readAt: { not: null },
      },
    })
  }),

  // 通知作成（システム用・テスト用）
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(200),
        message: z.string().min(1).max(1000),
        type: z.enum(['info', 'warning', 'success', 'error', 'reminder']).default('info'),
        actionUrl: z.string().optional(),
        actionText: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.notification.create({
        data: {
          userId: user.id,
          title: input.title,
          message: input.message,
          type: input.type,
          actionUrl: input.actionUrl,
          actionText: input.actionText,
        },
      })
    }),
})
