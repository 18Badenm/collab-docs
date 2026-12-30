// La Suite: DocumentAccessViewSet.update, .destroy
import { apiHandler } from '@/backend/core/api/handler'
import { deleteAccess, updateAccess } from '@/backend/core/api/viewsets'

export default apiHandler({
  async PATCH({ req, res, db, user }) {
    const { id, accessId } = req.query
    res.json(await updateAccess(db, user, id, accessId, req.body))
  },
  async DELETE({ req, res, db, user }) {
    const { id, accessId } = req.query
    res.json(await deleteAccess(db, user, id, accessId))
  },
})
