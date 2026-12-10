import type { MenuPage } from '../../router/menu'

export const dashboardShortcutDefinitions = [
  { component: 'system/user/index', title: 'userManagement', description: 'manageAccountsAndProfiles' },
  { component: 'system/department/index', title: 'departmentManagement', description: 'organizeDepartmentsAndTeams' },
  { component: 'system/role/index', title: 'rolePermissions', description: 'assignRolesAndPermissions' },
  { component: 'system/menu/index', title: 'menuConfiguration', description: 'managePagesAndNavigation' }
] as const

export function getDashboardEntries(pages: MenuPage[]) {
  return dashboardShortcutDefinitions.flatMap((shortcut) => {
    const page = pages.find((candidate) => candidate.component === shortcut.component)
    return page ? [{ ...shortcut, page }] : []
  })
}
