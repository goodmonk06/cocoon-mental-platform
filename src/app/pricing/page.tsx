'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import Link from 'next/link'

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: 980,
    features: [
      '無制限チャット',
      '日次ジャーナル',
      '基本的なケアプラン',
      'メールサポート',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 1980,
    features: [
      '無制限チャット',
      '日次ジャーナル + 詳細分析',
      'パーソナライズされたケアプラン',
      '優先メールサポート',
      'エクスポート機能',
      '高度なAIモデル（GPT-4）',
    ],
    recommended: true,
  },
]

export default function PricingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState<string | null>(null)

  const createCheckoutMutation =
    trpc.subscription.createCheckoutSession.useMutation({
      onSuccess: (data) => {
        if (data.url) {
          window.location.href = data.url
        }
      },
      onError: (error) => {
        alert(error.message)
        setIsLoading(null)
      },
    })

  const handleSelectPlan = (planId: 'basic' | 'pro') => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    setIsLoading(planId)
    createCheckoutMutation.mutate({ plan: planId })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <header className="container mx-auto px-4 py-6">
        <nav className="flex justify-between items-center">
          <Link href="/">
            <h1 className="text-2xl font-bold text-primary-600">Cocoon AI</h1>
          </Link>
          <div className="space-x-4">
            {status === 'authenticated' ? (
              <Link
                href="/dashboard"
                className="text-gray-600 hover:text-gray-900"
              >
                ダッシュボード
              </Link>
            ) : (
              <Link
                href="/auth/signin"
                className="text-gray-600 hover:text-gray-900"
              >
                ログイン
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              あなたに合ったプランを選択
            </h2>
            <p className="text-xl text-gray-600">
              7日間の無料トライアルで、すべての機能をお試しいただけます
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white rounded-lg shadow-lg p-8 ${
                  plan.recommended
                    ? 'border-2 border-primary-500 relative'
                    : 'border-2 border-gray-200'
                }`}
              >
                {plan.recommended && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <div className="bg-primary-500 text-white text-sm font-bold px-4 py-1 rounded-full">
                      おすすめ
                    </div>
                  </div>
                )}

                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {plan.name}
                </h3>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ¥{plan.price.toLocaleString()}
                  </span>
                  <span className="text-gray-600">/月</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSelectPlan(plan.id as 'basic' | 'pro')}
                  disabled={isLoading === plan.id}
                  className={`w-full px-6 py-3 rounded-lg font-semibold disabled:opacity-50 ${
                    plan.recommended
                      ? 'bg-primary-600 text-white hover:bg-primary-700'
                      : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  }`}
                >
                  {isLoading === plan.id ? '処理中...' : '始める'}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-left max-w-2xl mx-auto">
              <h3 className="font-bold text-yellow-900 mb-2">
                重要な注意事項
              </h3>
              <p className="text-yellow-800 text-sm">
                このサービスは医療行為ではありません。深刻な症状や緊急性がある場合は、
                必ず医療機関や専門家にご相談ください。
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              よくある質問
            </h3>

            <div className="space-y-4 text-left max-w-2xl mx-auto">
              <div className="bg-white rounded-lg shadow p-6">
                <h4 className="font-bold text-gray-900 mb-2">
                  無料トライアルはありますか?
                </h4>
                <p className="text-gray-600">
                  はい、すべてのプランで7日間の無料トライアルをご利用いただけます。
                </p>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <h4 className="font-bold text-gray-900 mb-2">
                  いつでもキャンセルできますか?
                </h4>
                <p className="text-gray-600">
                  はい、いつでもキャンセル可能です。キャンセル後も期間終了まではサービスをご利用いただけます。
                </p>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <h4 className="font-bold text-gray-900 mb-2">
                  プランの変更は可能ですか?
                </h4>
                <p className="text-gray-600">
                  はい、設定画面からいつでもプランを変更できます。
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-gray-100 mt-32">
        <div className="container mx-auto px-4 py-8 text-center text-gray-600">
          <p>&copy; 2024 Cocoon AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
