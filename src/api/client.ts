import { createAuthApi } from './modules/auth'
import type { RequestOptions } from './request'

export { ApiError, isUnauthorizedError, isNotFoundError } from './errors/ApiError'

// The login screen needs no HTTP client until the user interacts with the form.
const loadTransport = () => import('./transport')

export function prefetchTransport() {
  // A speculative failure must not prevent a later submit from trying again.
  void loadTransport().catch(() => undefined)
}

export async function request<T>(path: string, options?: RequestOptions): Promise<T> {
  const { transport } = await loadTransport()
  options?.signal?.throwIfAborted()
  return transport<T>(path, options)
}

export const api = createAuthApi(request)
