import type { Session } from '../../auth/types'
import type { createRequest } from '../request'
import { isNotFoundError } from '../errors/ApiError.ts'

export function createAuthApi(request: ReturnType<typeof createRequest>) {
  return {
    login: (json: { username: string; password: string; totpCode?: string; rememberMe: boolean }, signal?: AbortSignal) =>
      request<{ accessToken: string; expiresAt?: number }>('/auth/login', { json, signal }),
    resetPassword: (
      json: { username: string; totpCode: string; newPassword: string },
      signal: AbortSignal
    ) => request<null>('/auth/password/reset', { json, signal }),
    async session(token: string, signal?: AbortSignal): Promise<Session> {
      try {
        return await request('/auth/session', { token, signal })
      } catch (error) {
        if (signal?.aborted || !isNotFoundError(error)) throw error
        const [user, routes] = await Promise.all([
          request<Session['user']>('/auth/user', { token, signal }),
          request<Session['routes']>('/auth/routes', { token, signal })
        ])
        return { user, routes }
      }
    },
    logout: (token: string) =>
      request('/auth/logout', { token, method: 'POST', signal: AbortSignal.timeout(5000) })
  }
}
