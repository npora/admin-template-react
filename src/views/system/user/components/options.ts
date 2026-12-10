import type { DepartmentOption } from '../../../../api/modules/user'

export type DepartmentTreeOption = DepartmentOption & { disabled: boolean }

export function mapDepartmentOptions(items: DepartmentOption[]): DepartmentTreeOption[] {
  return items.map((item) => ({
    ...item,
    disabled: item.status === 0,
    children: mapDepartmentOptions(item.children ?? [])
  }))
}
