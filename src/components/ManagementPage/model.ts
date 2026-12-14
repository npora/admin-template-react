export type Value = string | number | boolean | null
export type ManagementRow = { id: number; children?: ManagementRow[] } & Record<string, unknown>

export function parseQuery(value: Value | undefined) {
  if (typeof value !== 'string' || !value.trim()) return null
  const data: unknown = JSON.parse(value)
  if (data !== null && (typeof data !== 'object' || Array.isArray(data) ||
    Object.entries(data).some(([key, item]) =>
      ['__proto__', 'constructor', 'prototype'].includes(key) ||
      !['string', 'number', 'boolean'].includes(typeof item) ||
      (typeof item === 'number' && !Number.isFinite(item))
    ))) throw new Error('Invalid query')
  return data
}

export function managementPayload(
  fields: { name: string; json?: boolean; initial?: Value }[],
  values: Record<string, Value>
) {
  return Object.fromEntries(fields.map(({ name, json, initial }) => {
    const value = values[name] ?? initial ?? null
    if (json) return [name, parseQuery(value)]
    if (name === 'parentId' && value === 0) return [name, null]
    return [name, typeof value === 'string' ? value.trim() || null : value]
  }))
}

export function branchIds(rows: ManagementRow[]): number[] {
  return rows.flatMap(row => row.children?.length ? [row.id, ...branchIds(row.children)] : [])
}

// Ant Design assumes string validation when the rule does not specify a type.
export function requiredRules(kind: string | undefined, required: boolean | undefined, message?: string) {
  if (!required) return []
  if (kind === 'number' || kind === 'select') return [{ required: true, type: 'number' as const, message }]
  if (kind === 'switch') return [{ required: true, type: 'boolean' as const, message }]
  return [{ required: true, type: 'string' as const, whitespace: true, message }]
}
