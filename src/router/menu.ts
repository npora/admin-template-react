export interface MenuNode {
  icon?: string
  keepAlive?: boolean
  fixedTab?: boolean
  activeMenu?: string
  routeQuery?: Record<string, string | number | boolean>
  order?: number
  name?: string
  path: string
  title: string
  component?: string
  redirect?: string
  alwaysShow?: boolean
  permissions?: Array<{ name: string; permission: string }>
  hidden?: boolean
  children?: MenuNode[]
}

export interface MenuPage {
  name?: string
  icon?: string
  keepAlive?: boolean
  fixedTab?: boolean
  activeMenu?: string
  routeQuery?: Record<string, string | number | boolean>
  order?: number
  permissions?: Array<{ name: string; permission: string }>
  path: string
  title: string
  section?: string
  component: string
  hidden: boolean
}

export interface MenuRedirect {
  path: string
  to: string
}

function joinPath(parent: string, path: string): string {
  const joined = path.startsWith('/') ? path : parent + '/' + path
  return joined.replace(/\/+$/, '') || '/'
}

function validPath(path: string): boolean {
  return !path.startsWith('//') && !path.includes('\\') && !/[?#]/.test(path)
}

export function normalizeRoutePath(path: string): string {
  const normalized = path.toLowerCase().replace(/\/+$/, '')
  return normalized || '/'
}

export function routePathMatches(left: string, right: string): boolean {
  return normalizeRoutePath(left) === normalizeRoutePath(right)
}

export function resolveRedirectPath(path: string, target: string): string {
  if (target.startsWith('/')) return target
  const base = path.endsWith('/') ? path : path + '/'
  return new URL(target, 'https://route.invalid' + base).pathname +
    new URL(target, 'https://route.invalid' + base).search +
    new URL(target, 'https://route.invalid' + base).hash
}

export function collectRedirects(nodes: MenuNode[], parent = ''): MenuRedirect[] {
  return nodes.flatMap((node) => {
    const path = joinPath(parent, node.path)
    if (!validPath(path)) return []
    const children = node.children ?? []
    const target = node.redirect
      ? resolveRedirectPath(path, node.redirect)
      : !node.component && children.length
        ? joinPath(path, children[0]!.path)
        : undefined
    return [
      ...(target ? [{ path, to: target }] : []),
      ...collectRedirects(children, path)
    ]
  })
}

export function collectPages(
  nodes: MenuNode[],
  parent = '',
  sections: string[] = [],
  hidden = false,
  translateTitle = (node: MenuNode) => node.title
): MenuPage[] {
  return nodes.flatMap((node) => {
    const path = joinPath(parent, node.path)
    if (!validPath(path)) return []
    const title = translateTitle(node)
    const isHidden = hidden || Boolean(node.hidden)
    const children = node.children ?? []
    const page = node.component
      ? [{
          path,
          title,
          section: sections.join(' / ') || undefined,
          component: node.component,
          hidden: isHidden,
          ...(node.name ? { name: node.name } : {}),
          ...(node.icon ? { icon: node.icon } : {}),
          ...(node.keepAlive !== undefined ? { keepAlive: node.keepAlive } : {}),
          ...(node.fixedTab !== undefined ? { fixedTab: node.fixedTab } : {}),
          ...(node.activeMenu ? { activeMenu: node.activeMenu } : {}),
          ...(node.routeQuery ? { routeQuery: node.routeQuery } : {}),
          ...(node.permissions ? { permissions: node.permissions } : {}),
          ...(node.order !== undefined ? { order: node.order } : {})
        }]
      : []
    const collapseSingleChild = !node.alwaysShow && children.length === 1
    const childSections = !node.component && !collapseSingleChild
      ? [...sections, title]
      : node.component
        ? [...sections, title]
        : sections
    return [
      ...page,
      ...collectPages(children, path, childSections, isHidden, translateTitle)
    ]
  })
}

export function menuAddress(page: MenuPage) {
  const query = new URLSearchParams(
    Object.entries(page.routeQuery ?? {}).map(([key, value]) => [key, String(value)])
  ).toString()
  return query ? page.path + '?' + query : page.path
}

/** Login may only resume a local route, never another login or an external URL. */
export function loginDestination(search: string): string {
  const value = new URLSearchParams(search).get('redirect')
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\') || [...value].some(char => char.charCodeAt(0) <= 32)) return '/dashboard'
  try {
    const url = new URL(value, 'https://route.invalid')
    const path = decodeURIComponent(url.pathname)
    if (path.startsWith('//') || path.includes('\\') || routePathMatches(path, '/login')) return '/dashboard'
    return url.pathname + url.search + url.hash
  } catch {
    return '/dashboard'
  }
}
