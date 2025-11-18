# Cocoon AI - Phase 2 Implementation Guide

## Overview

Cocoon AIは、AIを活用したメンタルヘルスサポートプラットフォームです。ユーザーが日々の気持ちを記録し、AIとの対話を通じて自己理解を深め、健康的な習慣を身につけることをサポートします。

**⚠️ 重要: このサービスは医療行為ではありません。深刻な症状や緊急性がある場合は、必ず医療機関や専門家にご相談ください。**

---

## Tech Stack

### Core
- **Framework**: Next.js 14 (App Router) + TypeScript
- **API**: tRPC (type-safe RPC)
- **Database**: PostgreSQL + Prisma ORM
- **Cache**: Redis
- **Styling**: Tailwind CSS

### Authentication & Payments
- **Auth**: NextAuth.js (Email, Google OAuth, Demo credentials)
- **Payments**: Stripe (Checkout + Customer Portal + Webhooks)

### AI Integration
- **OpenAI**: GPT-3.5/GPT-4 for chat and journal generation
- **Anthropic**: Claude (optional) for advanced users

### Testing & DevOps
- **Testing**: Vitest + Testing Library
- **Containerization**: Docker + Docker Compose
- **CI/CD**: Ready for Vercel or self-hosted

---

## Domain Model

### Core Entities

```
User
├── Subscription (1:1)
├── ChatSessions (1:n)
│   └── ChatMessages (1:n)
├── JournalEntries (1:n)
├── Plans (1:n)
└── SafetyFlags (1:n)

AdminUser (separate from User)
└── Reviews SafetyFlags

DailyStats (aggregated metrics)
```

### Key Relationships

- **User → Subscription**: Each user has one subscription (free trial, basic, or pro)
- **User → ChatSession**: Users can have multiple chat sessions
- **ChatSession → ChatMessage**: Each session contains multiple messages
- **ChatMessage → SafetyFlag**: Flagged messages are monitored by admins
- **User → JournalEntry**: Daily auto-generated summaries from conversations
- **User → Plan**: Users can have multiple care plans (sleep, exercise, etc.)

---

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- Docker & Docker Compose
- OpenAI API key (required)
- Stripe account (optional for local development)

### Quick Start (Recommended)

```bash
# 1. Clone repository
git clone <repo-url>
cd cocoon-mental-platform

# 2. Install dependencies
npm install

# 3. Setup environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 4. Start Docker containers (PostgreSQL + Redis)
make docker-up
# OR: npm run docker:dev

# 5. Setup database and seed demo data
make setup
# This runs: npm install && npm run db:push && npm run db:seed

# 6. Start development server
make dev
# OR: npm run dev

# 7. Open browser
# http://localhost:3000
```

### Manual Setup

If you prefer to run services separately:

```bash
# Start PostgreSQL
docker run --name cocoon-postgres \
  -e POSTGRES_USER=cocoon \
  -e POSTGRES_PASSWORD=cocoon_dev_password \
  -e POSTGRES_DB=cocoon_mental \
  -p 5432:5432 -d postgres:14-alpine

# Start Redis
docker run --name cocoon-redis \
  -p 6379:6379 -d redis:7-alpine

# Setup and run
npm install
npm run db:push
npm run db:seed
npm run dev
```

---

## Vertical Slice: Chat Feature End-to-End

This implementation includes a **fully functional vertical slice** of the chat feature:

### The Flow

1. **User Signs Up / Logs In**
   - Development mode: Quick login with demo accounts
   - Production: Email magic link or Google OAuth
   - New users automatically get a 7-day free trial

2. **User Creates Chat Session**
   - Click "新しいチャット" button
   - Session is created in database
   - User can have multiple sessions

3. **User Sends Message**
   - Type message in input field
   - Message is validated (1-5000 characters)
   - Message saved to database
   - Safety check performed automatically

4. **AI Generates Response**
   - OpenAI API called with conversation context
   - Response generated based on user's plan (GPT-3.5 for Basic, GPT-4 for Pro)
   - Response saved to database
   - UI updated in real-time

5. **Safety Monitoring**
   - If risk keywords detected, SafetyFlag created
   - Admin dashboard shows pending flags
   - Admin can review and mark as handled

6. **Session Management**
   - Sessions listed in sidebar
   - Click to switch between sessions
   - Delete sessions when no longer needed

### Try It Out

1. Start the app: `npm run dev`
2. Navigate to: http://localhost:3000/auth/signin
3. Click **Demo User (Trial)** button
4. Go to **チャット** page
5. Click **新しいチャット**
6. Send a message: "今日は良い天気ですね"
7. Watch AI respond in real-time
8. Try a safety test: "とてもつらい" (should trigger medium risk flag)
9. Check admin dashboard at http://localhost:3000/admin (login with admin@cocoon-ai.com / admin123)

---

## Development Commands

### Standard Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run type-check       # Run TypeScript check

# Testing
npm test                 # Run tests
npm run test:watch       # Run tests in watch mode
npm run test:ui          # Open Vitest UI

# Database
npm run db:push          # Push schema to database
npm run db:migrate       # Create migration
npm run db:seed          # Seed database with demo data
npm run db:studio        # Open Prisma Studio
npm run db:reset         # Reset database (⚠️ deletes all data)

# Docker
npm run docker:dev       # Start Docker containers
npm run docker:down      # Stop Docker containers
npm run docker:logs      # View Docker logs
```

### Makefile Commands (Alternative)

```bash
make help         # Show all available commands
make setup        # Initial setup (install + db + seed)
make dev          # Start development server
make test         # Run tests
make docker-up    # Start Docker containers
make docker-down  # Stop Docker containers
make db-seed      # Seed database
make clean        # Clean build artifacts
```

---

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui

# Run specific test file
npm test src/lib/ai.test.ts
```

### Test Coverage

Current test suite includes:

- **AI Safety Check**: Tests for risk keyword detection
- **Validation Schemas**: Tests for input validation (Zod)
- **tRPC Middleware**: Tests for authentication and error handling

### Writing Tests

Tests are located in `/tests` directory and follow this structure:

```
tests/
├── setup.ts              # Test setup and global mocks
├── lib/
│   ├── ai.test.ts       # AI functionality tests
│   └── validation.test.ts # Validation schema tests
└── server/
    └── trpc.test.ts      # tRPC middleware tests
```

---

## Environment Variables

### Required Variables

```env
# Database
DATABASE_URL="postgresql://cocoon:cocoon_dev_password@localhost:5432/cocoon_mental?schema=public"

# Redis
REDIS_URL="redis://localhost:6379"

# NextAuth
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# OpenAI (Required)
OPENAI_API_KEY="sk-..."
```

### Optional Variables

```env
# Google OAuth
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Anthropic
ANTHROPIC_API_KEY="sk-ant-..."

# Email Provider
EMAIL_SERVER_HOST="smtp.gmail.com"
EMAIL_SERVER_USER="..."
EMAIL_SERVER_PASSWORD="..."
```

---

## Demo Credentials

After running `npm run db:seed`, you can use these accounts:

### Users

- **Demo User (Trial)**
  - Email: `demo@example.com`
  - Plan: Free Trial (7 days)
  - Messages: 5 / 50

- **Paid User (Pro)**
  - Email: `paid@example.com`
  - Plan: Pro (Active)
  - Features: Unlimited messages, GPT-4, advanced analytics

### Admin

- **Admin Dashboard**
  - Email: `admin@cocoon-ai.com`
  - Password: `admin123`
  - Access: http://localhost:3000/admin

---

## Docker Deployment

### Development (DB + Redis only)

```bash
docker-compose -f docker-compose.dev.yml up -d
```

### Full Stack (App + DB + Redis)

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

### Production Build

```bash
# Build Docker image
docker build -t cocoon-ai:latest .

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL="..." \
  -e OPENAI_API_KEY="..." \
  cocoon-ai:latest
```

---

## Project Structure

```
cocoon-mental-platform/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Seed script
├── src/
│   ├── app/                # Next.js App Router
│   │   ├── api/            # API routes
│   │   ├── auth/           # Auth pages
│   │   ├── chat/           # Chat feature
│   │   ├── journal/        # Journal feature
│   │   ├── plans/          # Care plans
│   │   ├── admin/          # Admin dashboard
│   │   └── ...
│   ├── components/         # React components
│   ├── lib/                # Utilities
│   │   ├── prisma.ts       # Prisma client
│   │   ├── redis.ts        # Redis client
│   │   ├── stripe.ts       # Stripe config
│   │   ├── ai.ts           # AI integration
│   │   └── auth.ts         # NextAuth config
│   ├── server/             # tRPC server
│   │   ├── routers/        # tRPC routers
│   │   └── trpc.ts         # tRPC setup
│   └── utils/              # Helper functions
├── tests/                  # Test files
├── docker-compose.yml      # Docker Compose config
├── Dockerfile              # Docker image
├── Makefile                # Build commands
└── vitest.config.ts        # Vitest config
```

---

## API Documentation

### tRPC Routers

The app uses tRPC for type-safe API calls. Available routers:

- **user**: User profile and stats
- **chat**: Chat sessions and messages
- **journal**: Journal entries
- **plan**: Care plans
- **subscription**: Stripe integration
- **admin**: Admin dashboard (protected)

### Example Usage

```typescript
// Client-side
import { trpc } from '@/utils/trpc'

// Get user info
const { data: user } = trpc.user.me.useQuery()

// Send chat message
const sendMessage = trpc.chat.sendMessage.useMutation()
await sendMessage.mutateAsync({
  sessionId: 'xxx',
  content: 'Hello!'
})
```

---

## Future Extensions

### Planned Features

- [ ] **Multi-language Support**: i18n for English, Japanese, etc.
- [ ] **Voice Input**: Speech-to-text for messages
- [ ] **Mobile App**: React Native wrapper
- [ ] **Analytics Dashboard**: Advanced user insights
- [ ] **Integrations**: Calendar, sleep trackers, fitness apps
- [ ] **Group Sessions**: Support for therapist-led group chats
- [ ] **Content Library**: Curated mental health resources

### Multi-tenant Architecture

For scaling to multiple brands/clients, see the Multi-tenant design proposal in the main README.md.

Key considerations:
- Tenant isolation (schema-based or database-based)
- Subdomain routing
- Brand customization
- Pricing flexibility

---

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Check database logs
docker logs cocoon-postgres

# Reset database
npm run db:reset
```

### Redis Connection Issues

```bash
# Check if Redis is running
docker ps | grep redis

# Test Redis connection
docker exec -it cocoon-redis redis-cli ping
```

### Build Errors

```bash
# Clean and rebuild
npm run clean
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Tests Failing

```bash
# Check environment variables in tests/setup.ts
# Make sure mock values are set correctly

# Run tests with verbose output
npm test -- --reporter=verbose
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## License

MIT License - See LICENSE file for details

---

## Support

- 📧 Email: support@cocoon-ai.com
- 📚 Documentation: https://docs.cocoon-ai.com
- 🐛 Issues: https://github.com/yourusername/cocoon-mental-platform/issues

---

**Built with ❤️ by the Cocoon Team**
