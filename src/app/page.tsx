import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function Home() {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <header className="container mx-auto px-4 py-6">
        <nav className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary-600">Cocoon AI</h1>
          <div className="space-x-4">
            <Link
              href="/auth/signin"
              className="text-gray-600 hover:text-gray-900"
            >
              ログイン
            </Link>
            <Link
              href="/auth/signin"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700"
            >
              無料で始める
            </Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl font-bold mb-6 text-gray-900">
            あなたの心に寄り添う
            <br />
            AIメンタルヘルスサポート
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Cocoon AIは、AIがあなたの心の健康をサポートするプラットフォームです。
            <br />
            日々の悩みや不安を、いつでも安心して話せる場所を提供します。
          </p>

          <div className="flex justify-center gap-4 mb-16">
            <Link
              href="/auth/signin"
              className="bg-primary-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-primary-700"
            >
              7日間無料トライアル
            </Link>
            <Link
              href="#features"
              className="border-2 border-primary-600 text-primary-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-primary-50"
            >
              詳しく見る
            </Link>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-left max-w-2xl mx-auto">
            <h3 className="font-bold text-yellow-900 mb-2">重要な注意事項</h3>
            <p className="text-yellow-800 text-sm">
              このサービスは医療行為ではありません。深刻な症状や緊急性がある場合は、
              必ず医療機関や専門家にご相談ください。
            </p>
          </div>
        </div>

        <div id="features" className="mt-32 max-w-6xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">主な機能</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg shadow-sm">
              <div className="text-4xl mb-4">💬</div>
              <h4 className="text-xl font-bold mb-2">24/7 AIチャット</h4>
              <p className="text-gray-600">
                いつでもあなたの話を聞くAIアシスタント。
                深夜でも休日でも、あなたのペースで対話できます。
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-sm">
              <div className="text-4xl mb-4">📔</div>
              <h4 className="text-xl font-bold mb-2">日次ジャーナル</h4>
              <p className="text-gray-600">
                毎日の会話から自動でジャーナルを生成。
                あなたの心の変化を可視化します。
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-sm">
              <div className="text-4xl mb-4">🎯</div>
              <h4 className="text-xl font-bold mb-2">ケアプラン</h4>
              <p className="text-gray-600">
                睡眠、仕事、人間関係など、あなたに合わせた
                ケアプランを提案します。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-32 max-w-4xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">料金プラン</h3>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-lg shadow-sm border-2 border-gray-200">
              <h4 className="text-2xl font-bold mb-2">Basic</h4>
              <p className="text-4xl font-bold mb-4">
                ¥980<span className="text-lg font-normal text-gray-600">/月</span>
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  無制限チャット
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  日次ジャーナル
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  基本的なケアプラン
                </li>
              </ul>
              <Link
                href="/auth/signin"
                className="block text-center bg-gray-200 text-gray-800 px-6 py-3 rounded-lg hover:bg-gray-300"
              >
                始める
              </Link>
            </div>

            <div className="bg-white p-8 rounded-lg shadow-lg border-2 border-primary-500">
              <div className="bg-primary-500 text-white text-sm font-bold px-3 py-1 rounded inline-block mb-2">
                おすすめ
              </div>
              <h4 className="text-2xl font-bold mb-2">Pro</h4>
              <p className="text-4xl font-bold mb-4">
                ¥1,980<span className="text-lg font-normal text-gray-600">/月</span>
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  Basicの全機能
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  詳細分析とインサイト
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  パーソナライズケアプラン
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  優先サポート
                </li>
                <li className="flex items-center">
                  <span className="text-green-500 mr-2">✓</span>
                  高度なAIモデル（GPT-4）
                </li>
              </ul>
              <Link
                href="/auth/signin"
                className="block text-center bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
              >
                始める
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-gray-100 mt-32">
        <div className="container mx-auto px-4 py-8 text-center text-gray-600">
          <p>&copy; 2024 Cocoon AI. All rights reserved.</p>
          <p className="text-sm mt-2">
            このサービスは医療行為ではありません。
          </p>
        </div>
      </footer>
    </div>
  )
}
