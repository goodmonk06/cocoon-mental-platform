import { createTRPCRouter } from '../trpc'
import { userRouter } from './user'
import { chatRouter } from './chat'
import { journalRouter } from './journal'
import { planRouter } from './plan'
import { subscriptionRouter } from './subscription'
import { adminRouter } from './admin'

export const appRouter = createTRPCRouter({
  user: userRouter,
  chat: chatRouter,
  journal: journalRouter,
  plan: planRouter,
  subscription: subscriptionRouter,
  admin: adminRouter,
})

export type AppRouter = typeof appRouter
