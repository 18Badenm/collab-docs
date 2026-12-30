// La Suite: DocumentAccessViewSet.list, .create
import { apiHandler } from '@/backend/core/api/handler'
import { createAccess, listAccesses } from '@/backend/core/api/viewsets'

export default apiHandler({
  async GET({ req, res, db, user }) {
    res.json(await listAccesses(db, user, req.query.id))
  },
  async POST({ req, res, db, user }) {
    res.status(201).json(await createAccess(db, user, req.query.id, req.body))
  },
})
