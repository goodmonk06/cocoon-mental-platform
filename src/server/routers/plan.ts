import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

export const planRouter = createTRPCRouter({
  // プラン一覧取得
  getPlans: protectedProcedure
    .input(
      z.object({
        status: z.enum(['active', 'completed', 'archived']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.plan.findMany({
        where: {
          userId: user.id,
          ...(input.status && { status: input.status }),
        },
        orderBy: { createdAt: 'desc' },
      })
    }),

  // プラン作成
  createPlan: protectedProcedure
    .input(
      z.object({
        category: z.string(),
        title: z.string(),
        description: z.string(),
        goals: z.string(), // JSON文字列
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.plan.create({
        data: {
          userId: user.id,
          category: input.category,
          title: input.title,
          description: input.description,
          goals: input.goals,
        },
      })
    }),

  // プラン更新
  updatePlan: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        goals: z.string().optional(),
        status: z.enum(['active', 'completed', 'archived']).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const plan = await ctx.prisma.plan.findFirst({
        where: {
          id: input.id,
          userId: user.id,
        },
      })

      if (!plan) throw new TRPCError({ code: 'NOT_FOUND' })

      const { id, ...data } = input

      return ctx.prisma.plan.update({
        where: { id },
        data,
      })
    }),

  // プラン削除
  deletePlan: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 所有権確認
      const plan = await ctx.prisma.plan.findFirst({
        where: {
          id: input.id,
          userId: user.id,
        },
      })

      if (!plan) throw new TRPCError({ code: 'NOT_FOUND' })

      return ctx.prisma.plan.delete({
        where: { id: input.id },
      })
    }),
})
