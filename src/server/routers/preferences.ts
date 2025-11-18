import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { TRPCError } from '@trpc/server'

export const preferencesRouter = createTRPCRouter({
  // ユーザー設定取得
  get: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
      include: { preferences: true },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    // 設定が存在しない場合はデフォルト値で作成
    if (!user.preferences) {
      const defaultPreferences = await ctx.prisma.userPreferences.create({
        data: {
          userId: user.id,
          aiTone: 'empathetic',
          emailNotifications: true,
          dailyReminders: true,
          theme: 'light',
          language: 'ja',
        },
      })
      return defaultPreferences
    }

    return user.preferences
  }),

  // ユーザー設定更新
  update: protectedProcedure
    .input(
      z.object({
        aiTone: z.enum(['empathetic', 'professional', 'casual', 'motivational']).optional(),
        aiModel: z.string().optional(),
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
        dailyReminders: z.boolean().optional(),
        reminderTime: z.string().optional(), // HH:MM format
        theme: z.enum(['light', 'dark', 'auto']).optional(),
        language: z.enum(['ja', 'en']).optional(),
        timezone: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { preferences: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      // 設定が存在しない場合は作成、存在する場合は更新
      if (!user.preferences) {
        return ctx.prisma.userPreferences.create({
          data: {
            userId: user.id,
            ...input,
          },
        })
      }

      return ctx.prisma.userPreferences.update({
        where: { userId: user.id },
        data: input,
      })
    }),

  // AI トーン変更
  updateAITone: protectedProcedure
    .input(
      z.object({
        tone: z.enum(['empathetic', 'professional', 'casual', 'motivational']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { preferences: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      if (!user.preferences) {
        return ctx.prisma.userPreferences.create({
          data: {
            userId: user.id,
            aiTone: input.tone,
          },
        })
      }

      return ctx.prisma.userPreferences.update({
        where: { userId: user.id },
        data: { aiTone: input.tone },
      })
    }),

  // 通知設定更新
  updateNotifications: protectedProcedure
    .input(
      z.object({
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
        dailyReminders: z.boolean().optional(),
        reminderTime: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { preferences: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      if (!user.preferences) {
        return ctx.prisma.userPreferences.create({
          data: {
            userId: user.id,
            ...input,
          },
        })
      }

      return ctx.prisma.userPreferences.update({
        where: { userId: user.id },
        data: input,
      })
    }),

  // テーマ変更
  updateTheme: protectedProcedure
    .input(
      z.object({
        theme: z.enum(['light', 'dark', 'auto']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { preferences: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      if (!user.preferences) {
        return ctx.prisma.userPreferences.create({
          data: {
            userId: user.id,
            theme: input.theme,
          },
        })
      }

      return ctx.prisma.userPreferences.update({
        where: { userId: user.id },
        data: { theme: input.theme },
      })
    }),

  // 言語変更
  updateLanguage: protectedProcedure
    .input(
      z.object({
        language: z.enum(['ja', 'en']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { preferences: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      if (!user.preferences) {
        return ctx.prisma.userPreferences.create({
          data: {
            userId: user.id,
            language: input.language,
          },
        })
      }

      return ctx.prisma.userPreferences.update({
        where: { userId: user.id },
        data: { language: input.language },
      })
    }),

  // 設定リセット（デフォルトに戻す）
  reset: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    // 既存の設定を削除して再作成
    await ctx.prisma.userPreferences.deleteMany({
      where: { userId: user.id },
    })

    return ctx.prisma.userPreferences.create({
      data: {
        userId: user.id,
        aiTone: 'empathetic',
        emailNotifications: true,
        dailyReminders: true,
        theme: 'light',
        language: 'ja',
      },
    })
  }),
})
