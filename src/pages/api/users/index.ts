// People the current user can share with. La Suite: UserViewSet
import { apiHandler } from '@/backend/core/api/handler'
import { listDemoUsers } from '@/backend/core/models'

export default apiHandler({
  async GET({ res, db, user }) {
    res.json((await listDemoUsers(db)).filter((other) => other.id !== user.id))
  },
})
