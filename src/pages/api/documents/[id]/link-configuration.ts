// La Suite: DocumentViewSet.link_configuration
import { apiHandler } from '@/backend/core/api/handler'
import { updateLinkConfiguration } from '@/backend/core/api/viewsets'

export default apiHandler({
  async PUT({ req, res, db, user }) {
    res.json(await updateLinkConfiguration(db, user, req.query.id, req.body))
  },
})
