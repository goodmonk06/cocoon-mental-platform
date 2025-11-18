import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting seed...')

  // Clean existing data (in reverse order of dependencies)
  await prisma.eventLog.deleteMany()
  await prisma.webhookDelivery.deleteMany()
  await prisma.webhook.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.crisisResource.deleteMany()
  await prisma.sessionNote.deleteMany()
  await prisma.techniqueSession.deleteMany()
  await prisma.therapeuticTechnique.deleteMany()
  await prisma.progressMetric.deleteMany()
  await prisma.userPreferences.deleteMany()
  await prisma.moodCheckIn.deleteMany()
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

  // ========================================
  // Phase 3: New Domain Models
  // ========================================

  // Create User Preferences
  await prisma.userPreferences.createMany({
    data: [
      {
        userId: demoUser.id,
        aiTone: 'empathetic',
        emailNotifications: true,
        pushNotifications: false,
        dailyReminders: true,
        reminderTime: '09:00',
        theme: 'light',
        language: 'ja',
        timezone: 'Asia/Tokyo',
      },
      {
        userId: paidUser.id,
        aiTone: 'professional',
        aiModel: 'gpt-4',
        emailNotifications: true,
        pushNotifications: true,
        dailyReminders: true,
        reminderTime: '08:00',
        theme: 'dark',
        language: 'ja',
        timezone: 'Asia/Tokyo',
      },
    ],
  })

  console.log('⚙️ Created user preferences')

  // Create Mood Check-ins (past 7 days)
  const moodData = []
  const moods = ['happy', 'calm', 'neutral', 'anxious', 'sad', 'tired', 'excited']

  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)

    // Demo user mood check-ins
    moodData.push({
      userId: demoUser.id,
      mood: moods[i % moods.length],
      intensity: 5 + (i % 4),
      triggers: i % 3 === 0 ? '仕事のプレッシャー' : undefined,
      activities: i % 2 === 0 ? '散歩、音楽を聴く' : undefined,
      notes: i === 0 ? '今日は少し良い気分です' : undefined,
      createdAt: date,
    })

    // Paid user mood check-ins
    moodData.push({
      userId: paidUser.id,
      mood: moods[(i + 3) % moods.length],
      intensity: 6 + (i % 3),
      triggers: i % 2 === 0 ? 'ストレス' : undefined,
      activities: '瞑想、ヨガ',
      createdAt: date,
    })
  }

  await prisma.moodCheckIn.createMany({ data: moodData })

  console.log('😊 Created mood check-ins')

  // Create Therapeutic Techniques Library
  const techniques = await Promise.all([
    prisma.therapeuticTechnique.create({
      data: {
        name: '4-7-8呼吸法',
        category: 'breathing',
        description: '不安を和らげる効果的な呼吸法。4秒吸って、7秒止めて、8秒吐く。',
        instructions: JSON.stringify([
          '快適な姿勢で座る',
          '4秒かけて鼻から息を吸う',
          '7秒間息を止める',
          '8秒かけて口から息を吐く',
          '3-4回繰り返す',
        ]),
        duration: 5,
        difficulty: 'beginner',
      },
    }),
    prisma.therapeuticTechnique.create({
      data: {
        name: 'ボディスキャン瞑想',
        category: 'meditation',
        description: '体の各部位に意識を向けることで、リラックスと気づきを促進する。',
        instructions: JSON.stringify([
          '静かな場所で横になる',
          '目を閉じて深呼吸する',
          '足先から順番に体の各部位に意識を向ける',
          '緊張を感じたら、その部分を意識的にリラックスさせる',
          '全身をスキャンし終えたら、ゆっくり目を開ける',
        ]),
        duration: 15,
        difficulty: 'beginner',
      },
    }),
    prisma.therapeuticTechnique.create({
      data: {
        name: '認知再構成',
        category: 'cbt',
        description: 'ネガティブな思考パターンを特定し、より現実的でバランスの取れた考え方に変える。',
        instructions: JSON.stringify([
          'ネガティブな思考を書き出す',
          'その思考の証拠を探す',
          '反証も探す',
          'よりバランスの取れた考え方を作る',
          '新しい考え方を実践する',
        ]),
        duration: 20,
        difficulty: 'intermediate',
      },
    }),
    prisma.therapeuticTechnique.create({
      data: {
        name: '感謝日記',
        category: 'journaling',
        description: '毎日感謝できることを3つ書き出すことで、ポジティブな思考を育てる。',
        instructions: JSON.stringify([
          '静かな時間を見つける',
          '今日感謝できることを3つ考える',
          'それぞれについて簡単に書く',
          'なぜ感謝しているか理由も書く',
          '毎日続ける',
        ]),
        duration: 10,
        difficulty: 'beginner',
      },
    }),
    prisma.therapeuticTechnique.create({
      data: {
        name: 'プログレッシブ・マッスル・リラクセーション',
        category: 'meditation',
        description: '筋肉を意図的に緊張させてから緩めることで、深いリラクゼーションを得る。',
        instructions: JSON.stringify([
          '快適な姿勢で座るか横になる',
          '手から始めて、各筋肉群を5秒間緊張させる',
          '緊張を解いて10秒間リラックスする',
          '全身の筋肉群で繰り返す',
          '終わったら深呼吸を数回する',
        ]),
        duration: 20,
        difficulty: 'intermediate',
      },
    }),
    prisma.therapeuticTechnique.create({
      data: {
        name: 'マインドフルネス歩行',
        category: 'meditation',
        description: '歩くことに完全に意識を集中させる瞑想法。',
        instructions: JSON.stringify([
          '静かな場所で歩く',
          '足の動き、地面に触れる感覚に注目',
          '呼吸のリズムを意識する',
          '思考が浮かんでも、優しく歩行に意識を戻す',
          '10-15分続ける',
        ]),
        duration: 15,
        difficulty: 'beginner',
      },
    }),
  ])

  console.log('🧘 Created therapeutic techniques')

  // Create Technique Sessions (some completed, some ongoing)
  await prisma.techniqueSession.createMany({
    data: [
      // Demo user - completed sessions
      {
        userId: demoUser.id,
        techniqueId: techniques[0].id, // 4-7-8呼吸法
        startedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000),
        plannedDuration: 5,
        actualDuration: 5,
        rating: 4,
        notes: 'リラックスできました',
      },
      {
        userId: demoUser.id,
        techniqueId: techniques[3].id, // 感謝日記
        startedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 10 * 60 * 1000),
        plannedDuration: 10,
        actualDuration: 12,
        rating: 5,
        notes: 'とても良い習慣になりそうです',
      },
      // Paid user - completed sessions
      {
        userId: paidUser.id,
        techniqueId: techniques[1].id, // ボディスキャン瞑想
        startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 15 * 60 * 1000),
        plannedDuration: 15,
        actualDuration: 15,
        rating: 5,
      },
      {
        userId: paidUser.id,
        techniqueId: techniques[2].id, // 認知再構成
        startedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 20 * 60 * 1000),
        plannedDuration: 20,
        actualDuration: 22,
        rating: 4,
        notes: '思考パターンに気づけました',
      },
      {
        userId: paidUser.id,
        techniqueId: techniques[4].id, // PMR
        startedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 20 * 60 * 1000),
        plannedDuration: 20,
        actualDuration: 20,
        rating: 5,
        notes: '深くリラックスできました',
      },
    ],
  })

  console.log('📝 Created technique sessions')

  // Create Session Notes for existing chat sessions
  await prisma.sessionNote.createMany({
    data: [
      {
        sessionId: session1.id,
        summary: 'ユーザーは仕事のプレゼンテーションに対する不安を表明。',
        keyTopics: JSON.stringify(['仕事', '不安', 'プレゼンテーション']),
        sentiment: 'anxious',
        aiInsights: JSON.stringify([
          '不安は自然な反応として認識されている',
          '具体的な準備方法についてサポートが必要',
        ]),
        followUpSuggestions: JSON.stringify([
          'プレゼンの準備状況を確認',
          'リラクゼーション技法の提案',
        ]),
      },
      {
        sessionId: session2.id,
        summary: 'ストレス管理とリラックス方法について相談。',
        keyTopics: JSON.stringify(['ストレス', 'リラクゼーション', '自己ケア']),
        sentiment: 'neutral',
        aiInsights: JSON.stringify([
          'ストレス軽減への積極的な姿勢',
          '複数のテクニックを試す意欲がある',
        ]),
        followUpSuggestions: JSON.stringify([
          'テクニックの実践状況を確認',
          '効果的だったものをさらに深める',
        ]),
      },
    ],
  })

  console.log('📋 Created session notes')

  // Create Crisis Resources
  await prisma.crisisResource.createMany({
    data: [
      {
        name: 'いのちの電話',
        category: 'hotline',
        phoneNumber: '0570-783-556',
        description: '24時間、365日対応の自殺予防ホットライン',
        availability: '24/7',
        language: 'ja',
      },
      {
        name: '東京都夜間こころの電話相談',
        category: 'hotline',
        phoneNumber: '03-5155-5028',
        description: '夜間の心の悩み相談窓口',
        availability: '17:00-22:00（土日祝含む）',
        language: 'ja',
      },
      {
        name: 'よりそいホットライン',
        category: 'hotline',
        phoneNumber: '0120-279-338',
        description: 'どんな悩みにも寄り添う総合相談窓口',
        availability: '24/7',
        language: 'ja',
      },
      {
        name: 'こころの健康相談統一ダイヤル',
        category: 'hotline',
        phoneNumber: '0570-064-556',
        description: '全国共通の電話番号で、都道府県・政令指定都市が設置している相談窓口に接続',
        availability: '地域により異なる',
        language: 'ja',
      },
      {
        name: '精神科救急医療情報センター',
        category: 'emergency',
        phoneNumber: '0570-064-556',
        website: 'https://www.mhlw.go.jp/',
        description: '緊急時の精神科医療機関の情報提供',
        availability: '地域により異なる',
        language: 'ja',
      },
    ],
  })

  console.log('🆘 Created crisis resources')

  // Create Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: demoUser.id,
        title: 'ようこそCocoon AIへ！',
        message: '7日間の無料トライアルが始まりました。すべての機能をお試しください。',
        type: 'success',
        actionUrl: '/chat',
        actionText: 'チャットを開始',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        userId: demoUser.id,
        title: '今日の気分チェックイン',
        message: '今日はどんな気分ですか？気分を記録して、自分の傾向を把握しましょう。',
        type: 'reminder',
        actionUrl: '/mood',
        actionText: '気分を記録',
        createdAt: new Date(Date.now() - 30 * 60 * 1000),
      },
      {
        userId: paidUser.id,
        title: 'セッションが完了しました',
        message: 'ボディスキャン瞑想のセッションを完了しました！素晴らしいですね。',
        type: 'success',
        readAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        userId: paidUser.id,
        title: '7日間のストリーク達成！',
        message: '7日連続でCocoon AIを利用しました。継続は力なりです！',
        type: 'success',
        readAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    ],
  })

  console.log('🔔 Created notifications')

  // Create Progress Metrics
  await prisma.progressMetric.createMany({
    data: [
      {
        userId: demoUser.id,
        metricType: 'streak_days',
        value: 3,
        metadata: JSON.stringify({ lastActiveDate: new Date() }),
      },
      {
        userId: demoUser.id,
        metricType: 'total_sessions',
        value: 2,
      },
      {
        userId: demoUser.id,
        metricType: 'mood_average',
        value: 6.5,
        metadata: JSON.stringify({ period: 'last_7_days' }),
      },
      {
        userId: paidUser.id,
        metricType: 'streak_days',
        value: 7,
        metadata: JSON.stringify({ lastActiveDate: new Date() }),
      },
      {
        userId: paidUser.id,
        metricType: 'total_sessions',
        value: 15,
      },
      {
        userId: paidUser.id,
        metricType: 'mood_average',
        value: 7.2,
        metadata: JSON.stringify({ period: 'last_7_days' }),
      },
      {
        userId: paidUser.id,
        metricType: 'techniques_completed',
        value: 3,
      },
    ],
  })

  console.log('📈 Created progress metrics')

  console.log('\n✅ Seed completed successfully!')
  console.log('\n📝 Demo Credentials:')
  console.log('  Admin: admin@cocoon-ai.com / admin123')
  console.log('  Demo User: demo@example.com (trial)')
  console.log('  Paid User: paid@example.com (pro)')
  console.log('\n🎯 Phase 3 Features Seeded:')
  console.log('  • User Preferences (AI tone, notifications, theme)')
  console.log('  • Mood Check-ins (7 days of data)')
  console.log('  • Therapeutic Techniques (6 techniques: CBT, breathing, meditation)')
  console.log('  • Technique Sessions (completed practice sessions)')
  console.log('  • Session Notes (AI-generated summaries)')
  console.log('  • Crisis Resources (hotlines, emergency contacts)')
  console.log('  • Notifications (in-app alerts)')
  console.log('  • Progress Metrics (streaks, averages)')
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
