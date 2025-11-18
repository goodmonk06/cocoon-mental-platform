'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import { DashboardLayout } from '@/components/DashboardLayout'
import { BookOpen, Sparkles } from 'lucide-react'

export default function JournalPage() {
  const { status } = useSession()
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  )

  const { data: entries } = trpc.journal.getEntries.useQuery({ limit: 30 })
  const { data: currentEntry } = trpc.journal.getEntry.useQuery({
    date: selectedDate,
  })

  const generateEntryMutation = trpc.journal.generateEntry.useMutation({
    onSuccess: () => {
      alert('ジャーナルを生成しました!')
    },
    onError: (error) => {
      alert(error.message)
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

  const handleGenerateEntry = () => {
    if (
      confirm(
        'この日の会話からジャーナルを生成します。既存のジャーナルは上書きされます。よろしいですか?'
      )
    ) {
      generateEntryMutation.mutate({ date: selectedDate })
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <BookOpen className="w-8 h-8" />
            ジャーナル
          </h1>
          <p className="text-gray-600 mt-2">
            日々の振り返りと気づきを記録しましょう
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* カレンダー/エントリ一覧 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-gray-900 mb-4">過去のエントリ</h3>
            <div className="space-y-2">
              {entries?.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() =>
                    setSelectedDate(
                      new Date(entry.date).toISOString().split('T')[0]
                    )
                  }
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedDate ===
                    new Date(entry.date).toISOString().split('T')[0]
                      ? 'bg-primary-50 border-2 border-primary-500'
                      : 'bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <div className="font-medium text-gray-900">
                    {new Date(entry.date).toLocaleDateString('ja-JP', {
                      month: 'long',
                      day: 'numeric',
                    })}
                  </div>
                  {entry.mood && (
                    <div className="text-sm text-gray-600 mt-1">
                      {entry.mood === 'happy' && '😊'}
                      {entry.mood === 'neutral' && '😐'}
                      {entry.mood === 'sad' && '😢'}
                      {entry.mood === 'anxious' && '😰'}
                      {entry.mood === 'stressed' && '😫'}
                    </div>
                  )}
                </button>
              ))}

              {entries?.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-8">
                  まだエントリがありません
                </p>
              )}
            </div>
          </div>

          {/* エントリ詳細 */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">
                  {new Date(selectedDate).toLocaleDateString('ja-JP', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h3>
                <button
                  onClick={handleGenerateEntry}
                  disabled={generateEntryMutation.isLoading}
                  className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {currentEntry ? '再生成' : '生成'}
                </button>
              </div>

              {currentEntry ? (
                <div className="space-y-6">
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">
                      今日のまとめ
                    </h4>
                    <p className="text-gray-900 leading-relaxed">
                      {currentEntry.summary}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">
                      明日への一言
                    </h4>
                    <p className="text-primary-700 leading-relaxed font-medium">
                      {currentEntry.insight}
                    </p>
                  </div>

                  {currentEntry.mood && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-2">
                        今日の気分
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-3xl">
                          {currentEntry.mood === 'happy' && '😊'}
                          {currentEntry.mood === 'neutral' && '😐'}
                          {currentEntry.mood === 'sad' && '😢'}
                          {currentEntry.mood === 'anxious' && '😰'}
                          {currentEntry.mood === 'stressed' && '😫'}
                        </span>
                        <span className="text-gray-700 capitalize">
                          {currentEntry.mood}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📝</div>
                  <p className="text-gray-600 mb-4">
                    この日のジャーナルはまだありません
                  </p>
                  <p className="text-sm text-gray-500">
                    「生成」ボタンをクリックして、この日の会話から自動でジャーナルを作成できます
                  </p>
                </div>
              )}
            </div>

            {/* 統計やインサイト */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                <h4 className="font-semibold text-blue-900 mb-2">
                  継続日数
                </h4>
                <p className="text-3xl font-bold text-blue-700">
                  {entries?.length || 0}日
                </p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                <h4 className="font-semibold text-green-900 mb-2">
                  今月のエントリ
                </h4>
                <p className="text-3xl font-bold text-green-700">
                  {entries?.filter((e) => {
                    const entryDate = new Date(e.date)
                    const now = new Date()
                    return (
                      entryDate.getMonth() === now.getMonth() &&
                      entryDate.getFullYear() === now.getFullYear()
                    )
                  }).length || 0}
                  件
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
