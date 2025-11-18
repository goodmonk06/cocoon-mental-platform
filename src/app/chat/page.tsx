'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/utils/trpc'
import { DashboardLayout } from '@/components/DashboardLayout'
import { Send, Plus, Trash2 } from 'lucide-react'

export default function ChatPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [messageInput, setMessageInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: sessions, refetch: refetchSessions } = trpc.chat.getSessions.useQuery()
  const { data: messages, refetch: refetchMessages } = trpc.chat.getMessages.useQuery(
    { sessionId: selectedSessionId! },
    { enabled: !!selectedSessionId }
  )

  const createSessionMutation = trpc.chat.createSession.useMutation({
    onSuccess: (session) => {
      refetchSessions()
      setSelectedSessionId(session.id)
    },
  })

  const sendMessageMutation = trpc.chat.sendMessage.useMutation({
    onSuccess: () => {
      refetchMessages()
      refetchSessions()
      setMessageInput('')
      setIsSending(false)
    },
    onError: (error) => {
      alert(error.message)
      setIsSending(false)
    },
  })

  const deleteSessionMutation = trpc.chat.deleteSession.useMutation({
    onSuccess: () => {
      refetchSessions()
      setSelectedSessionId(null)
    },
  })

  useEffect(() => {
    if (sessions && sessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(sessions[0].id)
    }
  }, [sessions, selectedSessionId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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

  const handleCreateSession = () => {
    createSessionMutation.mutate()
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!messageInput.trim() || !selectedSessionId || isSending) return

    setIsSending(true)
    sendMessageMutation.mutate({
      sessionId: selectedSessionId,
      content: messageInput.trim(),
    })
  }

  const handleDeleteSession = (sessionId: string) => {
    if (confirm('このチャットを削除してもよろしいですか?')) {
      deleteSessionMutation.mutate({ sessionId })
    }
  }

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-4rem)] flex gap-4">
        {/* セッション一覧 */}
        <div className="w-80 bg-white rounded-lg shadow flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <button
              onClick={handleCreateSession}
              disabled={createSessionMutation.isLoading}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              <Plus className="w-5 h-5" />
              新しいチャット
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {sessions?.map((session) => (
              <div
                key={session.id}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                  selectedSessionId === session.id ? 'bg-primary-50' : ''
                }`}
                onClick={() => setSelectedSessionId(session.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {session.title}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {new Date(session.updatedAt).toLocaleDateString('ja-JP')}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteSession(session.id)
                    }}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {sessions?.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                <p>まだチャットがありません</p>
                <p className="text-sm mt-2">「新しいチャット」から始めましょう</p>
              </div>
            )}
          </div>
        </div>

        {/* チャットエリア */}
        <div className="flex-1 bg-white rounded-lg shadow flex flex-col">
          {selectedSessionId ? (
            <>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages?.length === 0 && (
                  <div className="text-center text-gray-500 mt-20">
                    <div className="text-6xl mb-4">💬</div>
                    <p className="text-lg">今の気持ちを話してみませんか?</p>
                    <p className="text-sm mt-2">
                      Cocoon AIが、あなたの話を聞きます。
                    </p>
                  </div>
                )}

                {messages?.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          message.role === 'user'
                            ? 'text-primary-100'
                            : 'text-gray-500'
                        }`}
                      >
                        {new Date(message.createdAt).toLocaleTimeString('ja-JP', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}

                {isSending && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-lg px-4 py-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-gray-200 p-4">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="メッセージを入力..."
                    disabled={isSending}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!messageInput.trim() || isSending}
                    className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>

                <p className="text-xs text-gray-500 mt-2 text-center">
                  このサービスは医療行為ではありません。緊急の場合は専門機関にご相談ください。
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <div className="text-6xl mb-4">👈</div>
                <p>チャットを選択するか、新しいチャットを作成してください</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
