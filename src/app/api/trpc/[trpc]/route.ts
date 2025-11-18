import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { appRouter } from '@/server/routers/_app'
import { createTRPCContext } from '@/server/trpc'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

const handler = async (req: Request) => {
  const session = await getServerSession(authOptions)

  return fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ session }),
  })
}

export { handler as GET, handler as POST }
