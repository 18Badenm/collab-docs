// Reads the one file of a multipart upload, enforcing the size limit while reading.
import type { IncomingMessage } from 'node:http'
import { PayloadTooLarge, ValidationError } from '../errors'
import { MAX_FILE_BYTES } from '../upload-limits'

// Room for the multipart boundaries and headers around the file.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 64 * 1024

export async function readUpload(
  req: IncomingMessage,
): Promise<{ fileName: string; bytes: Uint8Array }> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    // Keep reading past the limit, so the client receives the error instead of a reset.
    if (size <= MAX_BODY_BYTES) chunks.push(chunk as Buffer)
  }
  if (size > MAX_BODY_BYTES) throw new PayloadTooLarge('The file is larger than 1 MB.')

  let form: FormData
  try {
    form = await new Response(Buffer.concat(chunks), {
      headers: { 'content-type': req.headers['content-type'] ?? '' },
    }).formData()
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    throw new ValidationError('The upload could not be read.')
  }
  const file = form.get('file')
  if (!(file instanceof File)) throw new ValidationError('Choose a file to import.')
  return { fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }
}
