'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import { DashboardLayout } from '@/components/DashboardLayout'
import { Settings, CreditCard, User } from 'lucide-react'

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [name, setName] = useState('')

  const { data: user } = trpc.user.me.useQuery()
  const { data: subscription } = trpc.subscription.getCurrent.useQuery()

  const updateProfileMutation = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      alert('プロフィールを更新しました')
    },
  })

  const createPortalSessionMutation =
    trpc.subscription.createPortalSession.useMutation({
      onSuccess: (data) => {
        if (data.url) {
          window.location.href = data.url
        }
      },
    })

  if (status === 'unauthenticated') {
    router.push('/auth/signin')
    return null
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    )
  }

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfileMutation.mutate({ name })
  }

  const handleManageSubscription = () => {
    createPortalSessionMutation.mutate()
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Settings className="w-8 h-8" />
            設定
          </h1>
          <p className="text-gray-600 mt-2">
            アカウント設定とサブスクリプション管理
          </p>
        </div>

        <div className="space-y-6">
          {/* プロフィール設定 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
              <User className="w-6 h-6" />
              プロフィール
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  メールアドレス
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">
                  メールアドレスは変更できません
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  名前
                </label>
                <input
                  type="text"
                  value={name || user?.name || ''}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="あなたの名前"
                />
              </div>

              <button
                type="submit"
                disabled={updateProfileMutation.isLoading}
                className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                保存
              </button>
            </form>
          </div>

          {/* サブスクリプション */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
              <CreditCard className="w-6 h-6" />
              サブスクリプション
            </h2>

            {subscription ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-gray-900">
                      現在のプラン:{' '}
                      <span className="text-primary-600 capitalize">
                        {subscription.plan}
                      </span>
                    </p>
                    <p className="text-sm text-gray-600">
                      ステータス:{' '}
                      <span
                        className={
                          subscription.status === 'active'
                            ? 'text-green-600'
                            : 'text-yellow-600'
                        }
                      >
                        {subscription.status}
                      </span>
                    </p>
                    {subscription.stripeCurrentPeriodEnd && (
                      <p className="text-sm text-gray-600">
                        次回更新日:{' '}
                        {new Date(
                          subscription.stripeCurrentPeriodEnd
                        ).toLocaleDateString('ja-JP')}
                      </p>
                    )}
                  </div>
                </div>

                {subscription.stripeCustomerId && (
                  <button
                    onClick={handleManageSubscription}
                    disabled={createPortalSessionMutation.isLoading}
                    className="w-full bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 disabled:opacity-50"
                  >
                    {createPortalSessionMutation.isLoading
                      ? '読み込み中...'
                      : 'サブスクリプションを管理'}
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">
                  まだサブスクリプションに登録していません
                </p>
                <button
                  onClick={() => router.push('/pricing')}
                  className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
                >
                  プランを見る
                </button>
              </div>
            )}
          </div>

          {/* アカウント情報 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              アカウント情報
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">アカウント作成日:</span>
                <span className="font-medium">
                  {user?.createdAt &&
                    new Date(user.createdAt).toLocaleDateString('ja-JP')}
                </span>
              </div>

              {user?.trialEndsAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">トライアル終了日:</span>
                  <span className="font-medium">
                    {new Date(user.trialEndsAt).toLocaleDateString('ja-JP')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 危険なアクション */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-red-900 mb-2">危険な操作</h2>
            <p className="text-sm text-red-700 mb-4">
              アカウントを削除すると、すべてのデータが完全に削除されます。この操作は取り消せません。
            </p>
            <button
              onClick={() =>
                alert(
                  'アカウント削除機能は現在準備中です。サポートにお問い合わせください。'
                )
              }
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
            >
              アカウントを削除
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
