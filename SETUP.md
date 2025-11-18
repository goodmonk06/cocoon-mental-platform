# Cocoon AI - セットアップガイド

このドキュメントでは、Cocoon AIを最初から立ち上げるための詳細な手順を説明します。

## 前提条件

以下がインストールされていることを確認してください：

- Node.js 18.x以上
- PostgreSQL 14以上
- Redis 6以上
- npm, yarn, または pnpm

## ステップ1: リポジトリのクローン

```bash
git clone https://github.com/yourusername/cocoon-mental-platform.git
cd cocoon-mental-platform
```

## ステップ2: 依存関係のインストール

```bash
npm install
```

## ステップ3: データベースのセットアップ

### PostgreSQLの起動

ローカル環境の場合：

```bash
# macOS (Homebrew)
brew services start postgresql

# Linux (systemd)
sudo systemctl start postgresql

# Docker
docker run --name cocoon-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:14
```

### データベース作成

```bash
# PostgreSQLに接続
psql postgres

# データベース作成
CREATE DATABASE cocoon_mental;
\q
```

## ステップ4: Redisのセットアップ

```bash
# macOS (Homebrew)
brew services start redis

# Linux (systemd)
sudo systemctl start redis

# Docker
docker run --name cocoon-redis -p 6379:6379 -d redis:6
```

## ステップ5: 環境変数の設定

```bash
cp .env.example .env
```

`.env`ファイルを編集：

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/cocoon_mental?schema=public"

# Redis
REDIS_URL="redis://localhost:6379"

# NextAuth
NEXTAUTH_SECRET="your-random-secret-here"  # openssl rand -base64 32 で生成
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth (オプション)
GOOGLE_CLIENT_ID="your-client-id"
GOOGLE_CLIENT_SECRET="your-client-secret"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_ID_BASIC="price_..."
STRIPE_PRICE_ID_PRO="price_..."

# OpenAI
OPENAI_API_KEY="sk-..."

# Anthropic (オプション)
ANTHROPIC_API_KEY="sk-ant-..."

# Email (オプション - EmailProvider使用時)
EMAIL_SERVER_HOST="smtp.gmail.com"
EMAIL_SERVER_PORT="587"
EMAIL_SERVER_USER="your-email@gmail.com"
EMAIL_SERVER_PASSWORD="your-app-password"
EMAIL_FROM="noreply@cocoon-ai.com"
```

## ステップ6: Prismaのセットアップ

```bash
# スキーマをデータベースに適用
npx prisma db push

# Prismaクライアント生成
npx prisma generate
```

## ステップ7: Stripeの設定

### 1. Stripeアカウント作成

https://dashboard.stripe.com/register にアクセスして登録

### 2. 商品とプライスの作成

Stripeダッシュボード → Products → Add Product

- **Basic Plan**: ¥980/月
- **Pro Plan**: ¥1,980/月

作成後、Price IDを`.env`に設定

### 3. Webhook設定（開発環境）

```bash
# Stripe CLIをインストール
brew install stripe/stripe-cli/stripe

# Stripeにログイン
stripe login

# Webhookをフォワード
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

表示された`webhook secret`を`.env`の`STRIPE_WEBHOOK_SECRET`に設定

## ステップ8: 管理者ユーザーの作成

Prisma Studioを起動：

```bash
npx prisma studio
```

ブラウザで http://localhost:5555 を開き、`AdminUser`テーブルに以下を追加：

```
email: admin@example.com
name: Admin
password: (bcryptでハッシュ化したパスワード)
role: super_admin
```

パスワードのハッシュ化：

```bash
# Node.jsコンソールで実行
node
> const bcrypt = require('bcryptjs')
> bcrypt.hashSync('your-password', 10)
```

## ステップ9: 開発サーバーの起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開く

## ステップ10: 動作確認

1. ホームページにアクセス
2. 「無料で始める」からサインアップ
3. メール認証 or Google認証
4. ダッシュボードにリダイレクト
5. チャット機能を試す
6. ジャーナル、プランなどを試す

## トラブルシューティング

### データベース接続エラー

```bash
# PostgreSQLが起動しているか確認
pg_isready

# データベースが存在するか確認
psql -l | grep cocoon_mental
```

### Redis接続エラー

```bash
# Redisが起動しているか確認
redis-cli ping
# 応答: PONG
```

### Prismaエラー

```bash
# キャッシュをクリア
rm -rf node_modules/.prisma
npx prisma generate
```

### ビルドエラー

```bash
# 依存関係を再インストール
rm -rf node_modules package-lock.json
npm install
```

## 本番環境デプロイ

詳細は [DEPLOYMENT.md](DEPLOYMENT.md) を参照してください。

### 推奨プラットフォーム

- **Hosting**: Vercel
- **Database**: Vercel Postgres, Supabase, Neon
- **Redis**: Upstash Redis
- **Storage**: Vercel Blob, AWS S3

## 次のステップ

- [ ] Stripeの本番モードへの切り替え
- [ ] カスタムドメインの設定
- [ ] メール送信サービスの設定（SendGrid, Resendなど）
- [ ] エラー監視の設定（Sentry）
- [ ] 分析ツールの設定（Google Analytics, Vercel Analytics）
- [ ] セキュリティレビュー
- [ ] パフォーマンステスト

## サポート

問題が発生した場合は、以下を確認してください：

- [README.md](README.md) - プロジェクト概要
- [GitHub Issues](https://github.com/yourusername/cocoon-mental-platform/issues)
- Email: support@cocoon-ai.com
