export interface PreviewEntry {
  id: number
  parentId: number | null
  type: 'directory' | 'menu' | 'permission'
  title: string
  permission: string | null
  roleIds: number[]
  source: 'role' | 'inherited' | 'superAdmin'
}

export interface PermissionRow extends PreviewEntry {
  children?: PermissionRow[]
}

export function permissionTree(entries: PreviewEntry[]) {
  const nodes = new Map<number, PermissionRow>(entries.map(entry => [entry.id, { ...entry }]))
  const roots: PermissionRow[] = []
  for (const row of nodes.values()) {
    const parent = row.parentId === null ? undefined : nodes.get(row.parentId)
    if (parent) (parent.children ??= []).push(row)
    else roots.push(row)
  }
  return roots
}
