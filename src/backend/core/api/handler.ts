// La Suite: core/api/__init__.py exception_handler
import type { NextApiRequest, NextApiResponse } from 'next'
import { getCurrentUser } from '../authentication'
import { getDb, type Db } from '../db'
import { ApiError, NotAuthenticated } from '../errors'
import type { User } from '../models'

interface Context {
  req: NextApiRequest
  res: NextApiResponse
  db: Db
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type Methods<C> = Partial<Record<Method, (context: C) => Promise<void>>>

function route(methods: Methods<Context>) {
  return async (req: NextApiRequest, res: NextApiResponse): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store')
    try {
      const handle = methods[req.method as Method]
      if (!handle) {
        res.setHeader('Allow', Object.keys(methods).join(', '))
        throw new ApiError(405, 'method_not_allowed', 'Method not allowed.')
      }
      await handle({ req, res, db: await getDb() })
    } catch (error) {
      if (error instanceof ApiError) {
        res.status(error.status).json({ code: error.code, message: error.message })
        return
      }
      console.error(error)
      res.status(500).json({ code: 'server_error', message: 'Something went wrong.' })
    }
  }
}

/** For signing in and out. */
export const publicApiHandler = route

/** Every method requires a signed-in user. */
export function apiHandler(methods: Methods<Context & { user: User }>) {
  const guarded: Methods<Context> = {}
  for (const [method, handle] of Object.entries(methods)) {
    guarded[method as Method] = async (context) => {
      const user = await getCurrentUser(context.db, context.req.cookies)
      if (!user) throw new NotAuthenticated()
      await handle({ ...context, user })
    }
  }
  return route(guarded)
}
