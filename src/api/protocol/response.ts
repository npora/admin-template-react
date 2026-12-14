import { isRequestError } from '@npora/request/core'
import { ApiError } from '../errors/ApiError.ts'

function isCode(code: unknown): code is string | number {
  return typeof code === 'number' ? Number.isFinite(code) : typeof code === 'string' && !!code.trim()
}

export function unwrapApiResponse<T>(response: unknown): T {
  if (!response || typeof response !== 'object' ||
    !('code' in response) || !isCode(response.code) ||
    !('message' in response) || typeof response.message !== 'string' ||
    !('data' in response)) {
    throw new ApiError('服务器返回的数据格式异常。', 200, 'API_RESPONSE_INVALID')
  }
  if (response.code !== 0) throw new ApiError(response.message || '请求失败，请稍后重试。', 200, response.code)
  return response.data as T
}

function retryDeadline(header?: string | null): number {
  const value = header?.trim()
  if (!value) return 0
  const now = Date.now()
  const at = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value)
  return Number.isSafeInteger(at) && at > now ? at : 0
}

export function mapRequestError(error: unknown): unknown {
  if (!isRequestError<{ code?: unknown; message?: unknown }>(error) || !error.status) return error
  const { status, data } = error
  const message = data?.message
  return new ApiError(
    typeof message === 'string' && message.trim() && message.length <= 300 ? message : '请求失败，请稍后重试。',
    status,
    isCode(data?.code) ? data.code : undefined,
    status === 429 ? retryDeadline(error.response?.headers.get('Retry-After')) : 0
  )
}
