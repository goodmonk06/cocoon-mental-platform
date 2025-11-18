'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import Link from 'next/link'
import { DashboardLayout } from '@/components/DashboardLayout'

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const { data: user, isLoading: userLoading } = trpc.user.me.useQuery()
  const { data: stats } = trpc.user.getStats.useQuery()

  if (status === 'unauthenticated') {
    router.push('/auth/signin')
    return null
  }

  if (status === 'loading' || userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto" />
          <p className="mt-4 text-gray-600">読み込み中...</p>
        </div>
      </div>
    )
  }

  const isTrialActive = user?.isTrialActive
  const hasActiveSubscription = user?.hasActiveSubscription

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            こんにちは、{user?.name || 'ゲスト'}さん
          </h1>
          <p className="text-gray-600 mt-2">今日も一緒に、心の健康を大切にしましょう。</p>
        </div>

        {/* トライアル/サブスク状態 */}
        {isTrialActive && !hasActiveSubscription && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-blue-900">
                  無料トライアル中
                </h3>
                <p className="text-sm text-blue-700">
                  残り{stats?.messageLimit! - stats?.currentMessageCount!}メッセージ
                  {user?.trialEndsAt &&
                    ` • ${new Date(user.trialEndsAt).toLocaleDateString('ja-JP')}まで`}
                </p>
              </div>
              <Link
                href="/pricing"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                プランを見る
              </Link>
            </div>
          </div>
        )}

        {!isTrialActive && !hasActiveSubscription && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-red-900">
                  サブスクリプションが必要です
                </h3>
                <p className="text-sm text-red-700">
                  引き続きサービスをご利用いただくには、プランへの加入が必要です。
                </p>
              </div>
              <Link
                href="/pricing"
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                プランに加入
              </Link>
            </div>
          </div>
        )}

        {/* 統計カード */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-1">チャットセッション</div>
            <div className="text-3xl font-bold text-gray-900">
              {stats?.chatSessionCount || 0}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-1">メッセージ数</div>
            <div className="text-3xl font-bold text-gray-900">
              {stats?.messageCount || 0}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-1">ジャーナル</div>
            <div className="text-3xl font-bold text-gray-900">
              {stats?.journalCount || 0}
            </div>
          </div>
        </div>

        {/* クイックアクション */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/chat"
            className="bg-primary-600 text-white rounded-lg p-8 hover:bg-primary-700 transition-colors"
          >
            <div className="text-4xl mb-4">💬</div>
            <h3 className="text-2xl font-bold mb-2">チャットを始める</h3>
            <p className="text-primary-100">
              AIと会話して、今の気持ちを整理しましょう
            </p>
          </Link>

          <Link
            href="/journal"
            className="bg-white border-2 border-gray-200 rounded-lg p-8 hover:border-primary-300 transition-colors"
          >
            <div className="text-4xl mb-4">📔</div>
            <h3 className="text-2xl font-bold mb-2 text-gray-900">ジャーナル</h3>
            <p className="text-gray-600">
              日々の記録を振り返り、自分を見つめ直しましょう
            </p>
          </Link>

          <Link
            href="/plans"
            className="bg-white border-2 border-gray-200 rounded-lg p-8 hover:border-primary-300 transition-colors"
          >
            <div className="text-4xl mb-4">🎯</div>
            <h3 className="text-2xl font-bold mb-2 text-gray-900">ケアプラン</h3>
            <p className="text-gray-600">
              あなたに合わせたケアプランで、健康的な習慣を
            </p>
          </Link>

          <Link
            href="/settings"
            className="bg-white border-2 border-gray-200 rounded-lg p-8 hover:border-primary-300 transition-colors"
          >
            <div className="text-4xl mb-4">⚙️</div>
            <h3 className="text-2xl font-bold mb-2 text-gray-900">設定</h3>
            <p className="text-gray-600">
              アカウント設定やサブスクリプション管理
            </p>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  )
}
