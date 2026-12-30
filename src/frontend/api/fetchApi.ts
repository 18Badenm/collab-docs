// La Suite: api/fetchApi.ts, api/APIError.ts

export class APIError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'APIError'
    this.status = status
    this.code = code
  }
}

export async function fetchApi<T>(path: string, method: string, body?: unknown): Promise<T> {
  // A form sets its own Content-Type, with the multipart boundary.
  const isForm = body instanceof FormData
  let response: Response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (cause) {
    console.error(cause)
    throw new APIError(0, 'network_error', 'Could not reach the server. Check your connection.')
  }
  if (!response.ok) {
    // Errors raised by Next or the host before our handler are not JSON.
    const isJson = response.headers.get('content-type')?.includes('application/json')
    const error = isJson ? ((await response.json()) as { code?: string; message?: string }) : {}
    throw new APIError(
      response.status,
      error.code ?? 'request_failed',
      error.message ?? 'The request failed.',
    )
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}
