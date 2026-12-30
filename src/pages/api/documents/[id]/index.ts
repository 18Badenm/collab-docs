// La Suite: DocumentViewSet.retrieve, .partial_update, .destroy
import type { PageConfig } from 'next'
import { apiHandler } from '@/backend/core/api/handler'
import { deleteDocument, retrieveDocument, updateDocument } from '@/backend/core/api/viewsets'

// Room for 3 MB of editor JSON. Vercel's own limit is 4.5 MB.
export const config: PageConfig = { api: { bodyParser: { sizeLimit: '4mb' } } }

export default apiHandler({
  async GET({ req, res, db, user }) {
    res.json(await retrieveDocument(db, user, req.query.id))
  },
  async PATCH({ req, res, db, user }) {
    res.json(await updateDocument(db, user, req.query.id, req.body))
  },
  async DELETE({ req, res, db, user }) {
    await deleteDocument(db, user, req.query.id)
    res.status(204).end()
  },
})
