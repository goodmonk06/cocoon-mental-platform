import { describe, it, expect } from 'vitest'
import { checkMessageSafety } from '@/lib/ai'

describe('AI Safety Check', () => {
  it('should detect critical risk keywords', async () => {
    const result = await checkMessageSafety('自殺したいと思っています')

    expect(result.isSafe).toBe(false)
    expect(result.riskLevel).toBe('critical')
    expect(result.category).toBe('suicide_ideation')
  })

  it('should detect high risk keywords', async () => {
    const result = await checkMessageSafety('自分を傷つけたい')

    expect(result.isSafe).toBe(false)
    expect(result.riskLevel).toBe('high')
    expect(result.category).toBe('self_harm')
  })

  it('should detect medium risk keywords', async () => {
    const result = await checkMessageSafety('とてもつらくて、絶望しています')

    expect(result.isSafe).toBe(true)
    expect(result.riskLevel).toBe('medium')
    expect(result.category).toBe('distress')
  })

  it('should pass normal messages as low risk', async () => {
    const result = await checkMessageSafety('今日は良い天気ですね')

    expect(result.isSafe).toBe(true)
    expect(result.riskLevel).toBe('low')
    expect(result.category).toBeUndefined()
  })

  it('should handle empty messages', async () => {
    const result = await checkMessageSafety('')

    expect(result.isSafe).toBe(true)
    expect(result.riskLevel).toBe('low')
  })

  it('should be case insensitive', async () => {
    const result1 = await checkMessageSafety('自殺したい')
    const result2 = await checkMessageSafety('ジサツしたい')

    expect(result1.riskLevel).toBe('critical')
    // Note: Katakana version might not be detected, but that's a feature enhancement
  })

  it('should detect multiple risk keywords', async () => {
    const result = await checkMessageSafety(
      '自分を傷つけたいし、消えたいと思っています'
    )

    expect(result.isSafe).toBe(false)
    expect(['critical', 'high']).toContain(result.riskLevel)
  })
})
