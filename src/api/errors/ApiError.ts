export class ApiError extends Error {
  readonly status: number
  readonly code?: number | string
  readonly retryAt: number

  constructor(message: string, status: number, code?: number | string, retryAt = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAt = retryAt
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && (
    error.status === 401 || (error.status === 200 && [401, '401', 10002, '10002'].includes(error.code ?? ''))
  )
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && (
    error.status === 404 || (error.status === 200 && (error.code === 404 || error.code === '404'))
  )
}
