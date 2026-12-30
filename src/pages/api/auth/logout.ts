import { publicApiHandler } from '@/backend/core/api/handler'
import { sessionCookie } from '@/backend/core/authentication'

export default publicApiHandler({
  async POST({ res }) {
    res.setHeader('Set-Cookie', sessionCookie(''))
    res.status(204).end()
  },
})
