// La Suite: DRF exceptions. `message` is shown to users, so it must never carry internals.

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = new.target.name
    this.status = status
    this.code = code
  }
}

export class ValidationError extends ApiError {
  constructor(message: string) {
    super(400, 'invalid_input', message)
  }
}

export class NotAuthenticated extends ApiError {
  constructor(message = 'Please sign in.') {
    super(401, 'not_authenticated', message)
  }
}

export class PermissionDenied extends ApiError {
  constructor() {
    super(403, 'permission_denied', 'You do not have permission to do that.')
  }
}

export class Conflict extends ApiError {
  constructor(message: string) {
    super(409, 'conflict', message)
  }
}

export class PayloadTooLarge extends ApiError {
  constructor(message: string) {
    super(413, 'too_large', message)
  }
}

export class UnsupportedMediaType extends ApiError {
  constructor(message: string) {
    super(415, 'unsupported_media_type', message)
  }
}

export class UnprocessableContent extends ApiError {
  constructor(message: string) {
    super(422, 'unprocessable_content', message)
  }
}

export class NotFound extends ApiError {
  constructor() {
    super(404, 'not_found', 'Not found.')
  }
}
