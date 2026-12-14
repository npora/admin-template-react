import { createClient } from '@npora/request/core'
import { retryPlugin } from '@npora/request/plugins/retry'
import { mapRequestError, unwrapApiResponse } from './protocol/response.ts'

export interface RequestOptions {
  token?: string
  signal?: AbortSignal
  json?: object
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Record<string, string | number>
}

export function createRequest(baseURL: string) {
  const publicClient = createClient({
    baseURL,
    allowAbsoluteUrls: false,
    timeout: 10_000,
    totalTimeout: 30_000,
    fetchOptions: { credentials: 'same-origin', cache: 'no-store' }
  })
  const authenticatedClient = publicClient.extend().use(retryPlugin({
    retries: 2,
    methods: ['GET', 'HEAD', 'OPTIONS'],
    retryOnTimeout: false,
    respectRetryAfter: true,
    jitter: true,
    maxElapsedTime: 15_000
  }))

  return async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { token, signal, json, query, method = json ? 'POST' : 'GET' } = options
    const client = token ? authenticatedClient : publicClient
    try {
      const response = await client.request({
        url: path, method, signal, query, json,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      })
      return unwrapApiResponse<T>(response)
    } catch (error) {
      throw mapRequestError(error)
    }
  }
}
