import { z } from 'zod'
import { createTRPCRouter, protectedProcedure } from '../trpc'
import { stripe, STRIPE_PLANS } from '@/lib/stripe'
import { TRPCError } from '@trpc/server'

export const subscriptionRouter = createTRPCRouter({
  // 現在のサブスクリプション取得
  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
      include: { subscription: true },
    })

    if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

    return user.subscription
  }),

  // Checkout Session作成
  createCheckoutSession: protectedProcedure
    .input(
      z.object({
        plan: z.enum(['basic', 'pro']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { email: ctx.session.user.email! },
        include: { subscription: true },
      })

      if (!user) throw new TRPCError({ code: 'NOT_FOUND' })

      const planConfig = STRIPE_PLANS[input.plan]

      // 既存のStripe Customerを確認
      let customerId = user.subscription?.stripeCustomerId

      if (!customerId) {
        // 新規Customer作成
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: {
            userId: user.id,
          },
        })
        customerId = customer.id

        // DBに保存
        await ctx.prisma.subscription.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            stripeCustomerId: customerId,
            status: 'incomplete',
            plan: 'free',
          },
          update: {
            stripeCustomerId: customerId,
          },
        })
      }

      // Checkout Session作成
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: planConfig.priceId,
            quantity: 1,
          },
        ],
        success_url: `${process.env.NEXTAUTH_URL}/dashboard?success=true`,
        cancel_url: `${process.env.NEXTAUTH_URL}/pricing?canceled=true`,
        metadata: {
          userId: user.id,
          plan: input.plan,
        },
      })

      return { url: session.url }
    }),

  // Customer Portal Session作成
  createPortalSession: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
      include: { subscription: true },
    })

    if (!user || !user.subscription?.stripeCustomerId) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'サブスクリプションが見つかりません',
      })
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.subscription.stripeCustomerId,
      return_url: `${process.env.NEXTAUTH_URL}/dashboard`,
    })

    return { url: session.url }
  }),

  // サブスクリプションキャンセル
  cancel: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.prisma.user.findUnique({
      where: { email: ctx.session.user.email! },
      include: { subscription: true },
    })

    if (!user || !user.subscription?.stripeSubscriptionId) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'アクティブなサブスクリプションがありません',
      })
    }

    // Stripeでキャンセル
    await stripe.subscriptions.update(user.subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    })

    // DB更新
    await ctx.prisma.subscription.update({
      where: { userId: user.id },
      data: {
        canceledAt: new Date(),
      },
    })

    return { success: true }
  }),
})
