import type { RequestOptions } from '../request.ts'

export const dictColors = {
  primary: 'blue', success: 'success', warning: 'warning', danger: 'error', info: 'default'
} as const
export type DictTagType = keyof typeof dictColors
export interface DictOption {
  label: string
  value: string
  tagType: DictTagType
}

export function getDictOptions(
  request: <T>(path: string, options: RequestOptions) => Promise<T>,
  code: string, token: string, signal: AbortSignal
) {
  return request<DictOption[]>(`/system/dictionaries/${encodeURIComponent(code)}`, { token, signal })
}
