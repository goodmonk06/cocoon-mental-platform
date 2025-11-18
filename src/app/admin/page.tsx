'use client'

import { useState } from 'react'
import { trpc } from '@/utils/trpc'
import { Shield, Users, AlertTriangle, BarChart3 } from 'lucide-react'

export default function AdminDashboard() {
  const [timeRange, setTimeRange] = useState(30)

  const { data: stats, isLoading } = trpc.admin.getStats.useQuery()
  const { data: safetyFlags } = trpc.admin.getSafetyFlags.useQuery({
    reviewed: false,
    limit: 10,
  })
  const { data: dailyStats } = trpc.admin.getDailyStats.useQuery({
    days: timeRange,
  })

  const reviewSafetyFlagMutation = trpc.admin.reviewSafetyFlag.useMutation({
    onSuccess: () => {
      alert('レビューしました')
    },
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    )
  }

  const handleReviewFlag = (flagId: string) => {
    const notes = prompt('対応メモを入力してください（任意）:')
    reviewSafetyFlagMutation.mutate({
      id: flagId,
      notes: notes || undefined,
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary-600" />
            管理画面
          </h1>
          <p className="text-gray-600 mt-2">
            システム統計とユーザー管理
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* 統計カード */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">
                総ユーザー数
              </h3>
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {stats?.totalUsers || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              今日: +{stats?.todayNewUsers || 0}
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">
                有料ユーザー
              </h3>
              <BarChart3 className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {stats?.activeSubscriptions || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              アクティブサブスク
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">MAU</h3>
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {stats?.mau || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">月間アクティブ</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">
                未対応フラグ
              </h3>
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {stats?.pendingSafetyFlags || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">要対応</p>
          </div>
        </div>

        {/* 詳細統計 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              メッセージ統計
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">総メッセージ数:</span>
                <span className="font-semibold">
                  {stats?.totalMessages || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">今日のメッセージ:</span>
                <span className="font-semibold">
                  {stats?.todayMessages || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">総セッション数:</span>
                <span className="font-semibold">
                  {stats?.totalSessions || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              日次統計推移
            </h3>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
            >
              <option value={7}>過去7日</option>
              <option value={30}>過去30日</option>
              <option value={90}>過去90日</option>
            </select>
            <div className="text-sm text-gray-600">
              {dailyStats?.length || 0}件のデータポイント
            </div>
          </div>
        </div>

        {/* SafetyFlags */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              未対応のセーフティフラグ
            </h3>
          </div>

          <div className="divide-y divide-gray-200">
            {safetyFlags?.flags.map((flag) => (
              <div key={flag.id} className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        flag.riskLevel === 'critical'
                          ? 'bg-red-100 text-red-800'
                          : flag.riskLevel === 'high'
                          ? 'bg-orange-100 text-orange-800'
                          : flag.riskLevel === 'medium'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {flag.riskLevel.toUpperCase()}
                    </span>
                    <span className="ml-2 text-sm text-gray-600">
                      {flag.category}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(flag.createdAt).toLocaleString('ja-JP')}
                  </span>
                </div>

                <div className="mb-3">
                  <p className="text-sm text-gray-600 mb-1">ユーザー:</p>
                  <p className="font-medium">
                    {flag.user.name || flag.user.email}
                  </p>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">内容:</p>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded">
                    {flag.content}
                  </p>
                </div>

                <button
                  onClick={() => handleReviewFlag(flag.id)}
                  disabled={reviewSafetyFlagMutation.isLoading}
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  対応完了としてマーク
                </button>
              </div>
            ))}

            {safetyFlags?.flags.length === 0 && (
              <div className="p-12 text-center text-gray-500">
                <p>未対応のセーフティフラグはありません</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
