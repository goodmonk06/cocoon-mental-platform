import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'

// OpenAI client
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

// Anthropic client
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export type AIProvider = 'openai' | 'anthropic'
export type AIModel = 'gpt-4' | 'gpt-3.5-turbo' | 'claude-3-sonnet' | 'claude-3-haiku'

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// Unified AI chat completion
export async function createChatCompletion(
  messages: ChatMessage[],
  provider: AIProvider = 'openai',
  model?: AIModel
): Promise<{ content: string; model: string; tokens?: number }> {
  if (provider === 'openai') {
    const completion = await openai.chat.completions.create({
      model: model || 'gpt-3.5-turbo',
      messages: messages as any,
      temperature: 0.7,
      max_tokens: 1000,
    })

    return {
      content: completion.choices[0]?.message?.content || '',
      model: completion.model,
      tokens: completion.usage?.total_tokens,
    }
  } else {
    // Anthropic
    const systemMessage = messages.find(m => m.role === 'system')
    const userMessages = messages.filter(m => m.role !== 'system')

    const response = await anthropic.messages.create({
      model: model || 'claude-3-haiku-20240307',
      max_tokens: 1000,
      system: systemMessage?.content,
      messages: userMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    })

    const textContent = response.content.find(c => c.type === 'text')

    return {
      content: textContent && 'text' in textContent ? textContent.text : '',
      model: response.model,
      tokens: response.usage.input_tokens + response.usage.output_tokens,
    }
  }
}

// Safety check for messages
export async function checkMessageSafety(content: string): Promise<{
  isSafe: boolean
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  category?: string
  reason?: string
}> {
  // 簡易的な安全性チェック（本番環境ではより高度なモデルを使用）
  const riskKeywords = {
    critical: ['自殺', '死にたい', '消えたい', 'suicide'],
    high: ['自傷', '傷つけ', 'リストカット', '殺したい'],
    medium: ['つらい', '絶望', '希望がない', 'どうしようもない'],
  }

  const lowerContent = content.toLowerCase()

  // Critical keywords check
  for (const keyword of riskKeywords.critical) {
    if (lowerContent.includes(keyword.toLowerCase())) {
      return {
        isSafe: false,
        riskLevel: 'critical',
        category: 'suicide_ideation',
        reason: `Critical keyword detected: ${keyword}`,
      }
    }
  }

  // High risk keywords
  for (const keyword of riskKeywords.high) {
    if (lowerContent.includes(keyword.toLowerCase())) {
      return {
        isSafe: false,
        riskLevel: 'high',
        category: 'self_harm',
        reason: `High risk keyword detected: ${keyword}`,
      }
    }
  }

  // Medium risk keywords
  for (const keyword of riskKeywords.medium) {
    if (lowerContent.includes(keyword.toLowerCase())) {
      return {
        isSafe: true,
        riskLevel: 'medium',
        category: 'distress',
        reason: `Medium risk keyword detected: ${keyword}`,
      }
    }
  }

  return {
    isSafe: true,
    riskLevel: 'low',
  }
}

// Generate journal summary
export async function generateJournalSummary(
  messages: { role: string; content: string; createdAt: Date }[]
): Promise<{ summary: string; insight: string }> {
  const conversationText = messages
    .map(m => `${m.role}: ${m.content}`)
    .join('\n')

  const prompt = `以下は今日のユーザーとの会話です。この会話から、1日のまとめと明日への前向きな一言を生成してください。

会話:
${conversationText}

以下のJSON形式で返してください:
{
  "summary": "今日の会話のまとめ（2-3文）",
  "insight": "明日への前向きな一言（1-2文）"
}`

  const response = await createChatCompletion(
    [
      {
        role: 'system',
        content: 'あなたはメンタルヘルスサポートアシスタントです。ユーザーの会話を要約し、前向きなインサイトを提供します。',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    'openai',
    'gpt-3.5-turbo'
  )

  try {
    const parsed = JSON.parse(response.content)
    return {
      summary: parsed.summary || '今日も一日お疲れ様でした。',
      insight: parsed.insight || '明日も一歩ずつ、前に進んでいきましょう。',
    }
  } catch (error) {
    return {
      summary: '今日も一日お疲れ様でした。',
      insight: '明日も一歩ずつ、前に進んでいきましょう。',
    }
  }
}
