import { apiPrefix } from '../config/app'
import { createAuthApi } from './modules/auth'
import { createRequest } from './request'

export { ApiError, isUnauthorizedError, isNotFoundError } from './errors/ApiError'

export const request = createRequest(apiPrefix)
export const api = createAuthApi(request)
