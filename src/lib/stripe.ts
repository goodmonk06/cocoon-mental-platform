import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-10-28.acacia',
  typescript: true,
})

export const STRIPE_PLANS = {
  basic: {
    name: 'Basic Plan',
    priceId: process.env.STRIPE_PRICE_ID_BASIC!,
    price: 980,
    features: [
      '無制限チャット',
      '日次ジャーナル',
      '基本的なケアプラン',
      'メールサポート',
    ],
  },
  pro: {
    name: 'Pro Plan',
    priceId: process.env.STRIPE_PRICE_ID_PRO!,
    price: 1980,
    features: [
      '無制限チャット',
      '日次ジャーナル + 詳細分析',
      'パーソナライズされたケアプラン',
      '優先メールサポート',
      'エクスポート機能',
      '高度なAIモデル利用',
    ],
  },
}

export type PlanType = keyof typeof STRIPE_PLANS
