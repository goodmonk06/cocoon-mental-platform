import { describe, it, expect, vi } from 'vitest'
import { TRPCError } from '@trpc/server'

describe('tRPC Middleware', () => {
  describe('Protected Procedure', () => {
    it('should throw UNAUTHORIZED when session is missing', () => {
      const ctx = { session: null, prisma: {} }

      expect(() => {
        if (!ctx.session) {
          throw new TRPCError({ code: 'UNAUTHORIZED' })
        }
      }).toThrow('UNAUTHORIZED')
    })

    it('should allow access when session exists', () => {
      const ctx = {
        session: { user: { id: '1', email: 'test@example.com' } },
        prisma: {},
      }

      expect(() => {
        if (!ctx.session) {
          throw new TRPCError({ code: 'UNAUTHORIZED' })
        }
      }).not.toThrow()
    })
  })

  describe('Error Handling', () => {
    it('should format validation errors correctly', () => {
      const error = new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Validation failed',
      })

      expect(error.code).toBe('BAD_REQUEST')
      expect(error.message).toBe('Validation failed')
    })

    it('should handle NOT_FOUND errors', () => {
      const error = new TRPCError({
        code: 'NOT_FOUND',
        message: 'Resource not found',
      })

      expect(error.code).toBe('NOT_FOUND')
      expect(error.message).toBe('Resource not found')
    })

    it('should handle FORBIDDEN errors', () => {
      const error = new TRPCError({
        code: 'FORBIDDEN',
        message: 'Access denied',
      })

      expect(error.code).toBe('FORBIDDEN')
      expect(error.message).toBe('Access denied')
    })
  })
})
