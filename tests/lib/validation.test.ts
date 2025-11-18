import { describe, it, expect } from 'vitest'
import { z } from 'zod'

// Test validation schemas that should be used in the app
describe('Validation Schemas', () => {
  describe('Chat Message Validation', () => {
    const chatMessageSchema = z.object({
      sessionId: z.string().cuid(),
      content: z.string().min(1).max(5000),
    })

    it('should validate correct chat message', () => {
      const validMessage = {
        sessionId: 'clnxyz1234567890abcdef',
        content: 'こんにちは',
      }

      const result = chatMessageSchema.safeParse(validMessage)
      expect(result.success).toBe(true)
    })

    it('should reject empty content', () => {
      const invalidMessage = {
        sessionId: 'clnxyz1234567890abcdef',
        content: '',
      }

      const result = chatMessageSchema.safeParse(invalidMessage)
      expect(result.success).toBe(false)
    })

    it('should reject content exceeding max length', () => {
      const invalidMessage = {
        sessionId: 'clnxyz1234567890abcdef',
        content: 'a'.repeat(5001),
      }

      const result = chatMessageSchema.safeParse(invalidMessage)
      expect(result.success).toBe(false)
    })

    it('should reject invalid session ID format', () => {
      const invalidMessage = {
        sessionId: 'not-a-valid-cuid',
        content: 'こんにちは',
      }

      const result = chatMessageSchema.safeParse(invalidMessage)
      expect(result.success).toBe(false)
    })
  })

  describe('Plan Creation Validation', () => {
    const planSchema = z.object({
      category: z.string().min(1),
      title: z.string().min(1).max(200),
      description: z.string().min(1).max(1000),
      goals: z.string(), // Should be valid JSON
    })

    it('should validate correct plan', () => {
      const validPlan = {
        category: 'sleep',
        title: '質の良い睡眠',
        description: '毎日7-8時間の睡眠を確保する',
        goals: JSON.stringify(['23時就寝', '7時起床']),
      }

      const result = planSchema.safeParse(validPlan)
      expect(result.success).toBe(true)
    })

    it('should reject empty title', () => {
      const invalidPlan = {
        category: 'sleep',
        title: '',
        description: '説明',
        goals: '[]',
      }

      const result = planSchema.safeParse(invalidPlan)
      expect(result.success).toBe(false)
    })

    it('should reject title exceeding max length', () => {
      const invalidPlan = {
        category: 'sleep',
        title: 'a'.repeat(201),
        description: '説明',
        goals: '[]',
      }

      const result = planSchema.safeParse(invalidPlan)
      expect(result.success).toBe(false)
    })
  })

  describe('User Profile Validation', () => {
    const userProfileSchema = z.object({
      name: z.string().min(1).max(100).optional(),
      email: z.string().email(),
    })

    it('should validate correct profile', () => {
      const validProfile = {
        name: '田中太郎',
        email: 'tanaka@example.com',
      }

      const result = userProfileSchema.safeParse(validProfile)
      expect(result.success).toBe(true)
    })

    it('should allow profile without name', () => {
      const validProfile = {
        email: 'tanaka@example.com',
      }

      const result = userProfileSchema.safeParse(validProfile)
      expect(result.success).toBe(true)
    })

    it('should reject invalid email', () => {
      const invalidProfile = {
        name: '田中太郎',
        email: 'not-an-email',
      }

      const result = userProfileSchema.safeParse(invalidProfile)
      expect(result.success).toBe(false)
    })
  })

  describe('Subscription Plan Validation', () => {
    const subscriptionPlanSchema = z.enum(['basic', 'pro'])

    it('should validate basic plan', () => {
      const result = subscriptionPlanSchema.safeParse('basic')
      expect(result.success).toBe(true)
    })

    it('should validate pro plan', () => {
      const result = subscriptionPlanSchema.safeParse('pro')
      expect(result.success).toBe(true)
    })

    it('should reject invalid plan', () => {
      const result = subscriptionPlanSchema.safeParse('enterprise')
      expect(result.success).toBe(false)
    })
  })
})
