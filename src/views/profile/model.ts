import type { Session } from '../../auth/types'

export type Account = Session['user']

export interface Details {
  displayName: string
  email: string
  mobile: string
  avatar: string
  bio: string
}

export function profileKey(user: Account) {
  return `npora-react-profile:${user.id}:${user.username}`
}

export function validAvatar(value: string) {
  if (!value) return true
  try {
    const url = new URL(value)
    return value.length <= 500 && ['http:', 'https:'].includes(url.protocol) &&
      Boolean(url.hostname) && !url.username && !url.password
  } catch {
    return false
  }
}

export function normalizeDetails(input: Details): Details {
  return {
    displayName: input.displayName.trim(), avatar: input.avatar.trim(),
    email: input.email.trim(), mobile: input.mobile.trim(), bio: input.bio.trim()
  }
}

export function readDetails(raw: string | null, fallback: Details): Details {
  if (!raw) return fallback
  try {
    const fields = JSON.parse(raw)
    if (!fields || !Object.keys(fallback).every(key => typeof fields[key] === 'string')) return fallback
    const data = normalizeDetails(fields)
    if (!data.displayName || data.displayName.length > 100 || data.mobile.length > 32 ||
      data.bio.length > 400 || data.email.length > 255 || !validAvatar(data.avatar) ||
      (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))) return fallback
    return data
  } catch {
    return fallback
  }
}
