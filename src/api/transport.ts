import { apiPrefix } from '../config/app'
import { createRequest } from './request'

export const transport = createRequest(apiPrefix)
