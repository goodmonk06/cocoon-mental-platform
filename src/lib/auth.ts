import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import EmailProvider from 'next-auth/providers/email'
import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import { prisma } from './prisma'

const isDevelopment = process.env.NODE_ENV === 'development'

// Build providers array conditionally
const providers: any[] = []

// Development-only: Credentials provider for demo accounts
if (isDevelopment) {
  providers.push(
    CredentialsProvider({
      id: 'demo',
      name: 'Demo Account',
      credentials: {
        email: { label: 'Email', type: 'email' },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null

        // Allow demo accounts to login without password in development
        const demoEmails = ['demo@example.com', 'paid@example.com']
        if (demoEmails.includes(credentials.email)) {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          })

          if (user) {
            return {
              id: user.id,
              email: user.email,
              name: user.name,
            }
          }
        }

        return null
      },
    })
  )
}

// Email provider (only if configured)
if (process.env.EMAIL_SERVER_HOST && process.env.EMAIL_FROM) {
  providers.push(
    EmailProvider({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
    })
  )
}

// Google OAuth (only if configured)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  )
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    async session({ session, user, token }) {
      if (session.user) {
        // For credentials provider (demo), get user from token
        if (token?.sub) {
          session.user.id = token.sub
        } else if (user) {
          session.user.id = user.id
        }
      }
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id
      }
      return token
    },
    async signIn({ user, account }) {
      // Skip for credentials provider as user already exists
      if (account?.provider === 'demo') {
        return true
      }

      // 新規ユーザーの場合、無料トライアルを開始
      const existingUser = await prisma.user.findUnique({
        where: { email: user.email! },
      })

      if (!existingUser) {
        // This is a new user from OAuth/Email
        const trialEndsAt = new Date()
        trialEndsAt.setDate(trialEndsAt.getDate() + 7)

        // User is created by adapter, we just update trial info
        const createdUser = await prisma.user.findUnique({
          where: { email: user.email! },
        })

        if (createdUser) {
          await prisma.user.update({
            where: { id: createdUser.id },
            data: {
              trialStartedAt: new Date(),
              trialEndsAt,
            },
          })

          // Create subscription record
          await prisma.subscription.create({
            data: {
              userId: createdUser.id,
              status: 'trialing',
              plan: 'free',
            },
          })
        }
      }

      return true
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  session: {
    strategy: isDevelopment ? 'jwt' : 'database',
  },
}
