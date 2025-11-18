'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import { DashboardLayout } from '@/components/DashboardLayout'
import { Target, Plus, Trash2 } from 'lucide-react'

const CATEGORIES = [
  { id: 'sleep', name: '睡眠', icon: '😴' },
  { id: 'work', name: '仕事', icon: '💼' },
  { id: 'relationships', name: '人間関係', icon: '👥' },
  { id: 'exercise', name: '運動', icon: '🏃' },
  { id: 'nutrition', name: '栄養', icon: '🥗' },
  { id: 'mindfulness', name: 'マインドフルネス', icon: '🧘' },
  { id: 'hobbies', name: '趣味', icon: '🎨' },
  { id: 'other', name: 'その他', icon: '📌' },
]

export default function PlansPage() {
  const { status } = useSession()
  const router = useRouter()
  const [isCreating, setIsCreating] = useState(false)
  const [newPlan, setNewPlan] = useState({
    category: 'sleep',
    title: '',
    description: '',
    goals: '',
  })

  const { data: plans, refetch } = trpc.plan.getPlans.useQuery({
    status: 'active',
  })

  const createPlanMutation = trpc.plan.createPlan.useMutation({
    onSuccess: () => {
      refetch()
      setIsCreating(false)
      setNewPlan({ category: 'sleep', title: '', description: '', goals: '' })
    },
  })

  const updatePlanMutation = trpc.plan.updatePlan.useMutation({
    onSuccess: () => {
      refetch()
    },
  })

  const deletePlanMutation = trpc.plan.deletePlan.useMutation({
    onSuccess: () => {
      refetch()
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

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault()
    createPlanMutation.mutate(newPlan)
  }

  const handleCompletePlan = (planId: string) => {
    updatePlanMutation.mutate({
      id: planId,
      status: 'completed',
    })
  }

  const handleDeletePlan = (planId: string) => {
    if (confirm('このプランを削除してもよろしいですか?')) {
      deletePlanMutation.mutate({ id: planId })
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <Target className="w-8 h-8" />
                ケアプラン
              </h1>
              <p className="text-gray-600 mt-2">
                あなたの目標と習慣を管理しましょう
              </p>
            </div>
            <button
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
            >
              <Plus className="w-5 h-5" />
              新しいプラン
            </button>
          </div>
        </div>

        {isCreating && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              新しいプランを作成
            </h3>
            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  カテゴリ
                </label>
                <select
                  value={newPlan.category}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, category: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  タイトル
                </label>
                <input
                  type="text"
                  value={newPlan.title}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, title: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="例: 毎日7時間睡眠"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  説明
                </label>
                <textarea
                  value={newPlan.description}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, description: e.target.value })
                  }
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="このプランの詳細を記入してください"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  目標 (JSON形式)
                </label>
                <textarea
                  value={newPlan.goals}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, goals: e.target.value })
                  }
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                  placeholder='["週5日は23時までに就寝", "朝7時に起床"]'
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={createPlanMutation.isLoading}
                  className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  作成
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300"
                >
                  キャンセル
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {plans?.map((plan) => {
            const category = CATEGORIES.find((c) => c.id === plan.category)
            let goals: string[] = []
            try {
              goals = JSON.parse(plan.goals)
            } catch (e) {
              goals = [plan.goals]
            }

            return (
              <div key={plan.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{category?.icon}</div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {plan.title}
                      </h3>
                      <p className="text-sm text-gray-600">{category?.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeletePlan(plan.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-gray-700 mb-4">{plan.description}</p>

                <div className="mb-4">
                  <h4 className="font-semibold text-gray-700 mb-2">目標:</h4>
                  <ul className="space-y-1">
                    {goals.map((goal, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <span className="text-primary-600 mt-1">✓</span>
                        <span className="text-gray-700">{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleCompletePlan(plan.id)}
                  className="w-full bg-green-50 text-green-700 px-4 py-2 rounded-lg hover:bg-green-100 font-medium"
                >
                  完了としてマーク
                </button>
              </div>
            )
          })}
        </div>

        {plans?.length === 0 && !isCreating && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              まだプランがありません
            </h3>
            <p className="text-gray-600 mb-6">
              新しいプランを作成して、目標達成に向けて一歩ずつ進みましょう
            </p>
            <button
              onClick={() => setIsCreating(true)}
              className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
            >
              最初のプランを作成
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
