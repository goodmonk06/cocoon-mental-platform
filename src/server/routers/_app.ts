import { createTRPCRouter } from '../trpc'
import { userRouter } from './user'
import { chatRouter } from './chat'
import { journalRouter } from './journal'
import { planRouter } from './plan'
import { subscriptionRouter } from './subscription'
import { adminRouter } from './admin'
import { moodCheckInRouter } from './moodCheckIn'
import { preferencesRouter } from './preferences'
import { techniquesRouter } from './techniques'
import { notificationsRouter } from './notifications'

export const appRouter = createTRPCRouter({
  user: userRouter,
  chat: chatRouter,
  journal: journalRouter,
  plan: planRouter,
  subscription: subscriptionRouter,
  admin: adminRouter,
  moodCheckIn: moodCheckInRouter,
  preferences: preferencesRouter,
  techniques: techniquesRouter,
  notifications: notificationsRouter,
})

export type AppRouter = typeof appRouter
