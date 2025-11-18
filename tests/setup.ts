import { beforeAll, afterAll, afterEach } from 'vitest'

// Setup runs before all tests
beforeAll(() => {
  // Mock environment variables for tests
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test'
  process.env.REDIS_URL = 'redis://localhost:6379'
  process.env.NEXTAUTH_SECRET = 'test-secret'
  process.env.NEXTAUTH_URL = 'http://localhost:3000'
})

// Cleanup after each test
afterEach(() => {
  // Clear any mocks
})

// Cleanup after all tests
afterAll(() => {
  // Final cleanup
})
