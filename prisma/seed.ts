import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting seed...')

  // Clean existing data (in reverse order of dependencies)
  await prisma.safetyFlag.deleteMany()
  await prisma.chatMessage.deleteMany()
  await prisma.chatSession.deleteMany()
  await prisma.journalEntry.deleteMany()
  await prisma.plan.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.account.deleteMany()
  await prisma.session.deleteMany()
  await prisma.user.deleteMany()
  await prisma.adminUser.deleteMany()
  await prisma.dailyStats.deleteMany()

  console.log('🧹 Cleaned existing data')

  // Create Admin User
  const adminPassword = await hash('admin123', 10)
  const admin = await prisma.adminUser.create({
    data: {
      email: 'admin@cocoon-ai.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'super_admin',
    },
  })

  console.log('👤 Created admin user:', admin.email)

  // Create Demo Users
  const trialEndsAt = new Date()
  trialEndsAt.setDate(trialEndsAt.getDate() + 7)

  const demoUser = await prisma.user.create({
    data: {
      email: 'demo@example.com',
      name: 'Demo User',
      trialStartedAt: new Date(),
      trialEndsAt,
      messageCount: 5,
    },
  })

  const paidUser = await prisma.user.create({
    data: {
      email: 'paid@example.com',
      name: 'Paid User',
      trialStartedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      trialEndsAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      messageCount: 150,
    },
  })

  console.log('👥 Created demo users')

  // Create Subscriptions
  await prisma.subscription.create({
    data: {
      userId: demoUser.id,
      status: 'trialing',
      plan: 'free',
    },
  })

  await prisma.subscription.create({
    data: {
      userId: paidUser.id,
      status: 'active',
      plan: 'pro',
      stripeCustomerId: 'cus_demo_123',
      stripeSubscriptionId: 'sub_demo_123',
      stripePriceId: 'price_demo_123',
      stripeCurrentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  })

  console.log('💳 Created subscriptions')

  // Create Chat Sessions and Messages
  const session1 = await prisma.chatSession.create({
    data: {
      userId: demoUser.id,
      title: '今日の気持ち',
      updatedAt: new Date(),
    },
  })

  await prisma.chatMessage.createMany({
    data: [
      {
        sessionId: session1.id,
        role: 'user',
        content: 'こんにちは。今日は少し不安な気持ちがあります。',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        sessionId: session1.id,
        role: 'assistant',
        content:
          'こんにちは。不安な気持ちをお持ちなのですね。よろしければ、その不安について詳しく教えていただけますか？どのような状況で不安を感じていらっしゃいますか？',
        model: 'gpt-3.5-turbo',
        tokens: 150,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000 + 5000),
      },
      {
        sessionId: session1.id,
        role: 'user',
        content: '仕事のプレゼンがあって、うまくいくか心配で...',
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      },
      {
        sessionId: session1.id,
        role: 'assistant',
        content:
          'プレゼンへの不安を感じていらっしゃるのですね。それは自然な感情です。準備は進んでいますか？どの部分が特に気になっていますか？',
        model: 'gpt-3.5-turbo',
        tokens: 120,
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000 + 5000),
      },
    ],
  })

  const session2 = await prisma.chatSession.create({
    data: {
      userId: paidUser.id,
      title: 'ストレス管理について',
      updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
  })

  await prisma.chatMessage.createMany({
    data: [
      {
        sessionId: session2.id,
        role: 'user',
        content: '最近、ストレスが溜まっていて、リラックスする方法を知りたいです。',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
      {
        sessionId: session2.id,
        role: 'assistant',
        content:
          'ストレスを感じていらっしゃるのですね。リラックス方法として、深呼吸、瞑想、軽い運動、好きな音楽を聴くなど、様々な方法があります。どれか試してみたことはありますか？',
        model: 'gpt-4',
        tokens: 200,
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000 + 5000),
      },
    ],
  })

  console.log('💬 Created chat sessions and messages')

  // Create Journal Entries
  await prisma.journalEntry.createMany({
    data: [
      {
        userId: demoUser.id,
        date: new Date(),
        summary:
          '今日は仕事のプレゼンについて不安を感じていました。でも、その不安を言葉にすることで、少し気持ちが楽になりました。',
        insight:
          '明日も一歩ずつ、準備を進めていきましょう。不安は自然な感情です。それを認めることが大切です。',
        mood: 'anxious',
      },
      {
        userId: demoUser.id,
        date: new Date(Date.now() - 24 * 60 * 60 * 1000),
        summary: '昨日は比較的穏やかな一日でした。散歩をして気分転換ができました。',
        insight: '日々の小さな積み重ねが、心の健康につながります。',
        mood: 'neutral',
      },
      {
        userId: paidUser.id,
        date: new Date(Date.now() - 24 * 60 * 60 * 1000),
        summary:
          'ストレス管理について話し合いました。リラックス方法をいくつか教えてもらいました。',
        insight: '自分に合ったストレス解消法を見つけることが大切です。',
        mood: 'happy',
      },
    ],
  })

  console.log('📔 Created journal entries')

  // Create Care Plans
  await prisma.plan.createMany({
    data: [
      {
        userId: demoUser.id,
        category: 'sleep',
        title: '質の良い睡眠を取る',
        description: '毎日7-8時間の睡眠を確保し、睡眠の質を向上させる',
        goals: JSON.stringify([
          '23時までに就寝する',
          '朝7時に起床する',
          '就寝1時間前にスマホを見ない',
        ]),
        status: 'active',
      },
      {
        userId: demoUser.id,
        category: 'exercise',
        title: '毎日の軽い運動',
        description: '体を動かして気分転換とストレス解消を図る',
        goals: JSON.stringify([
          '毎朝10分のストレッチ',
          '週3回、30分のウォーキング',
        ]),
        status: 'active',
      },
      {
        userId: paidUser.id,
        category: 'mindfulness',
        title: 'マインドフルネス実践',
        description: '瞑想や深呼吸で心を落ち着ける習慣をつける',
        goals: JSON.stringify([
          '毎朝5分の瞑想',
          'ストレスを感じたら深呼吸',
          '週1回、15分のマインドフルネス',
        ]),
        status: 'active',
      },
      {
        userId: paidUser.id,
        category: 'work',
        title: '仕事とプライベートのバランス',
        description: '仕事とプライベートの時間を明確に分ける',
        goals: JSON.stringify([
          '18時には仕事を終える',
          '週末は仕事のメールを見ない',
          '休憩時間を必ず取る',
        ]),
        status: 'active',
      },
    ],
  })

  console.log('🎯 Created care plans')

  // Create Safety Flag (demo only - not real crisis)
  await prisma.safetyFlag.create({
    data: {
      userId: demoUser.id,
      riskLevel: 'medium',
      category: 'distress',
      content: 'プレゼンがうまくいくか心配で、夜も眠れません。',
      reviewed: false,
    },
  })

  console.log('🛡️ Created safety flag (demo)')

  // Create Daily Stats
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  await prisma.dailyStats.createMany({
    data: [
      {
        date: today,
        activeUsers: 2,
        newUsers: 2,
        totalMessages: 6,
        totalSessions: 2,
        newSubscriptions: 2,
        revenue: 1980,
      },
      {
        date: new Date(today.getTime() - 24 * 60 * 60 * 1000),
        activeUsers: 1,
        newUsers: 0,
        totalMessages: 2,
        totalSessions: 1,
        newSubscriptions: 0,
        revenue: 0,
      },
    ],
  })

  console.log('📊 Created daily stats')

  console.log('✅ Seed completed successfully!')
  console.log('\n📝 Demo Credentials:')
  console.log('  Admin: admin@cocoon-ai.com / admin123')
  console.log('  Demo User: demo@example.com (trial)')
  console.log('  Paid User: paid@example.com (pro)')
  console.log('\n🌐 Visit http://localhost:3000')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
