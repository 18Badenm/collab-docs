// La Suite: DocumentViewSet.list, .create
import type { PageConfig } from 'next'
import { apiHandler } from '@/backend/core/api/handler'
import { readUpload } from '@/backend/core/api/upload'
import { createDocument, createDocumentFromFile, listDocuments } from '@/backend/core/api/viewsets'

// Off, so the upload size is enforced while the body is read.
// maxDuration stops a crafted file that would keep the Markdown parser busy.
export const config: PageConfig = { api: { bodyParser: false }, maxDuration: 15 }

export default apiHandler({
  async GET({ res, db, user }) {
    res.json(await listDocuments(db, user))
  },
  async POST({ req, res, db, user }) {
    if (!req.headers?.['content-type']?.startsWith('multipart/form-data')) {
      res.status(201).json(await createDocument(db, user))
      return
    }
    const { fileName, bytes } = await readUpload(req)
    res.status(201).json(await createDocumentFromFile(db, user, fileName, bytes))
  },
})
