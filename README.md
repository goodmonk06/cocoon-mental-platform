# Cocoon AI - メンタルヘルスサポートプラットフォーム

<div align="center">

![Cocoon AI Logo](https://via.placeholder.com/200x100?text=Cocoon+AI)

**AIがサポートする、あなたの心の健康プラットフォーム**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![tRPC](https://img.shields.io/badge/tRPC-11-blue)](https://trpc.io/)
[![Prisma](https://img.shields.io/badge/Prisma-5.20-green)](https://www.prisma.io/)

</div>

---

## ⚠️ 重要な免責事項

**このサービスは医療行為ではありません。**

Cocoon AIは、日常的なメンタルヘルスサポートとセルフケアを目的としたツールです。以下の点にご注意ください：

- ✅ 日常的な悩みや不安の相談
- ✅ 気分の記録と振り返り
- ✅ セルフケアの習慣づくり
- ❌ 医療診断や治療の代替
- ❌ 緊急時の危機介入
- ❌ 専門的な心理療法

**深刻な症状、自傷行為や自殺念慮がある場合は、必ず医療機関や専門家にご相談ください。**

### 緊急連絡先

- **いのちの電話**: 0570-783-556
- **こころの健康相談統一ダイヤル**: 0570-064-556
- **救急**: 119

---

## 📋 目次

- [概要](#概要)
- [主な機能](#主な機能)
- [技術スタック](#技術スタック)
- [アーキテクチャ](#アーキテクチャ)
- [セットアップ](#セットアップ)
- [開発](#開発)
- [デプロイ](#デプロイ)
- [マルチテナント設計案](#マルチテナント設計案)
- [ライセンス](#ライセンス)

---

## 🎯 概要

Cocoon AIは、AIを活用したメンタルヘルスサポートプラットフォームです。ユーザーが日々の気持ちを記録し、AIとの対話を通じて自己理解を深め、健康的な習慣を身につけることをサポートします。

### 主な特徴

- 🤖 **AI チャット**: OpenAI/Anthropic APIを使用した24/7対話サポート
- 📔 **自動ジャーナル**: 日々の会話から自動生成される振り返り
- 🎯 **ケアプラン**: パーソナライズされた目標管理
- 🛡️ **安全性チェック**: リスク検知と管理者への通知機能
- 💳 **サブスクリプション**: Stripeによる柔軟な課金システム
- 📊 **管理ダッシュボード**: 統計とユーザー管理

---

## 🚀 主な機能

### 1. AIチャット機能

- リアルタイムでAIとの対話
- セッション管理（複数の会話スレッド）
- メッセージ履歴の保存
- コンテキストを考慮した応答生成

### 2. 安全性管理

- メッセージ内容の自動リスク検知
- リスクレベル分類（low, medium, high, critical）
- 管理者への通知とレビュー機能
- 緊急時の専門機関案内

### 3. ジャーナル機能

- 日次の自動サマリー生成
- 気分トラッキング
- 過去のエントリ閲覧
- インサイトと振り返り

### 4. ケアプラン

- カテゴリ別のプラン管理（睡眠、仕事、運動など）
- 目標設定と進捗管理
- カスタマイズ可能なゴール

### 5. サブスクリプション管理

- 7日間の無料トライアル
- Basic/Proプラン
- Stripe Checkout統合
- Customer Portalでの自己管理

### 6. 管理画面

- システム統計ダッシュボード
- ユーザー管理
- SafetyFlag監視と対応
- 日次/月次レポート

---

## 🛠️ 技術スタック

### フロントエンド

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **tRPC** (型安全なAPI通信)
- **React Query** (データフェッチング)
- **NextAuth.js** (認証)

### バックエンド

- **Node.js**
- **tRPC** (API層)
- **Prisma** (ORM)
- **PostgreSQL** (データベース)
- **Redis** (キャッシング)

### 外部サービス

- **OpenAI API** (GPT-3.5/GPT-4)
- **Anthropic API** (Claude)
- **Stripe** (決済)
- **Vercel** (ホスティング推奨)

---

## 🏗️ アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                        User Interface                        │
│                    (Next.js App Router)                      │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      │ tRPC (Type-safe API)
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                     API Layer (tRPC)                         │
│  ┌──────────┬──────────┬──────────┬──────────┬───────────┐  │
│  │  User    │  Chat    │ Journal  │   Plan   │Subscription│ │
│  │ Router   │ Router   │ Router   │  Router  │  Router   │  │
│  └──────────┴──────────┴──────────┴──────────┴───────────┘  │
└─────────────────────┬───────────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
         │            │            │
┌────────▼─────┐ ┌───▼───────┐ ┌─▼────────────┐
│  PostgreSQL  │ │   Redis   │ │ External APIs│
│  (Prisma)    │ │  (Cache)  │ │ • OpenAI     │
│              │ │           │ │ • Anthropic  │
│ • Users      │ │ • Session │ │ • Stripe     │
│ • Sessions   │ │ • Rate    │ │              │
│ • Messages   │ │   Limit   │ └──────────────┘
│ • Journals   │ │           │
│ • Plans      │ └───────────┘
│ • SafetyFlags│
└──────────────┘
```

### データフロー

1. **ユーザー認証**: NextAuth.js → PostgreSQL
2. **チャット**: User → tRPC → AI API → PostgreSQL
3. **安全性チェック**: Message → AI検知 → SafetyFlag → 管理者通知
4. **ジャーナル生成**: 日次バッチ → 会話履歴取得 → AI要約 → PostgreSQL
5. **決済**: User → Stripe Checkout → Webhook → PostgreSQL更新

---

## 📦 セットアップ

### 必要な環境

- Node.js 18.x以上
- PostgreSQL 14以上
- Redis 6以上
- npm or yarn or pnpm

### インストール

```bash
# リポジトリをクローン
git clone https://github.com/yourusername/cocoon-mental-platform.git
cd cocoon-mental-platform

# 依存関係をインストール
npm install

# 環境変数を設定
cp .env.example .env
# .envファイルを編集して必要な値を設定

# データベースのセットアップ
npx prisma db push
npx prisma generate

# 開発サーバーを起動
npm run dev
```

### 環境変数の設定

`.env`ファイルに以下を設定してください：

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/cocoon_mental"

# Redis
REDIS_URL="redis://localhost:6379"

# NextAuth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# OpenAI
OPENAI_API_KEY="sk-..."

# Anthropic
ANTHROPIC_API_KEY="sk-ant-..."
```

詳細は `.env.example` を参照してください。

---

## 💻 開発

### スクリプト

```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# 本番環境で起動
npm run start

# データベースマイグレーション
npm run db:push

# Prisma Studio（DBビューア）
npm run db:studio

# Linting
npm run lint
```

### ディレクトリ構造

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   ├── auth/              # 認証ページ
│   ├── chat/              # チャットUI
│   ├── journal/           # ジャーナルUI
│   ├── plans/             # ケアプランUI
│   ├── admin/             # 管理画面
│   └── ...
├── components/            # Reactコンポーネント
├── lib/                   # ユーティリティ
│   ├── prisma.ts         # Prismaクライアント
│   ├── redis.ts          # Redisクライアント
│   ├── stripe.ts         # Stripe設定
│   └── ai.ts             # AI統合
├── server/               # tRPCサーバー
│   ├── routers/          # tRPCルーター
│   └── trpc.ts           # tRPC設定
├── types/                # TypeScript型定義
└── utils/                # ヘルパー関数

prisma/
└── schema.prisma         # データベーススキーマ
```

---

## 🚢 デプロイ

### Vercel (推奨)

1. Vercelアカウントを作成
2. GitHubリポジトリを接続
3. 環境変数を設定
4. デプロイ

### 必要な設定

- **データベース**: Vercel Postgres or Supabase or Neon
- **Redis**: Upstash Redis
- **環境変数**: すべての`.env`変数をVercelに設定

### Stripe Webhook設定

```bash
# Stripe CLIでWebhookをテスト
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# 本番環境では、Stripeダッシュボードで設定
# URL: https://your-domain.com/api/webhooks/stripe
# イベント: checkout.session.completed, customer.subscription.updated, etc.
```

---

## 🏢 マルチテナント設計案

### 将来的なマルチブランド展開に向けて

Cocoon AIを複数のブランドやクライアント向けに展開する場合の設計案：

#### 1. テナント分離戦略

**オプションA: データベース分離**
```
各テナントごとに独立したデータベースを持つ
pros: 完全な分離、セキュリティ高
cons: 運用コスト高、スケール難
```

**オプションB: スキーマ分離（推奨）**
```
同一DBで、テナントIDによる論理分離
pros: コスト効率良、管理しやすい
cons: クエリに注意必要
```

#### 2. スキーマ変更案

```prisma
model Tenant {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  domain    String?  @unique

  // ブランディング
  logo      String?
  primaryColor String?

  // 設定
  settings  Json

  createdAt DateTime @default(now())

  // リレーション
  users     User[]
  plans     Plan[]
}

model User {
  id        String   @id @default(cuid())
  tenantId  String   // 追加
  tenant    Tenant   @relation(fields: [tenantId], references: [id])

  // ... 既存フィールド

  @@index([tenantId])
}
```

#### 3. 実装のポイント

1. **テナント識別**
   - サブドメイン: `client1.cocoon-ai.com`
   - カスタムドメイン: `mental.client.com`

2. **ミドルウェア**
   ```typescript
   // テナントコンテキストの注入
   export const tenantMiddleware = t.middleware(async ({ ctx, next }) => {
     const tenant = await getTenantFromRequest(ctx.req)
     return next({
       ctx: {
         ...ctx,
         tenant,
       },
     })
   })
   ```

3. **Row Level Security (RLS)**
   - すべてのクエリに`tenantId`フィルタを自動適用
   - Prisma拡張を使用

4. **料金体系**
   - テナントごとのサブスクリプション
   - ユーザー数ベースの従量課金
   - カスタムプラン対応

#### 4. 移行パス

1. Phase 1: 現在の単一テナント運用
2. Phase 2: テナント概念の導入（後方互換）
3. Phase 3: マルチテナント機能の有効化
4. Phase 4: 完全なマルチブランド対応

---

## 🔐 セキュリティ

- 全てのAPIエンドポイントは認証必須
- パスワードはbcryptでハッシュ化
- CSRF保護（NextAuth.js）
- Rate Limiting（Redis）
- SQLインジェクション対策（Prisma）
- XSS対策（React自動エスケープ）

---

## 📊 監視とロギング

### 推奨ツール

- **APM**: Vercel Analytics or Datadog
- **エラートラッキング**: Sentry
- **ログ**: Vercel Logs or LogRocket
- **アップタイム監視**: Better Uptime

---

## 🤝 コントリビューション

プルリクエストを歓迎します！大きな変更の場合は、まずissueを開いて変更内容を議論してください。

---

## 📄 ライセンス

MIT License - 詳細は[LICENSE](LICENSE)ファイルを参照してください。

---

## 👥 サポート

- 📧 Email: support@cocoon-ai.com
- 📚 ドキュメント: https://docs.cocoon-ai.com
- 💬 Discord: https://discord.gg/cocoon-ai

---

## 🙏 謝辞

このプロジェクトは、オープンソースコミュニティの素晴らしいツールとライブラリによって支えられています。

- Next.js チーム
- tRPC チーム
- Prisma チーム
- そして、すべてのコントリビューター

---

<div align="center">

**Cocoon AIで、あなたの心の健康をサポートします** 💙

Made with ❤️ by the Cocoon Team

</div>
