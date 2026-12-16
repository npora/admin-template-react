import test from 'node:test'
import assert from 'node:assert/strict'
import { collectPages, collectRedirects } from '../src/router/menu.ts'
import { cacheOrder } from '../src/layout/page-cache.ts'
import { can } from '../src/auth/permissions.ts'

test('1,000 menu nodes, 500 routes, 2,000 permissions and 1,000 switches keep the cache bounded', () => {
  const menus = Array.from({ length: 500 }, (_, index) => ({
    path: '/group-' + index,
    title: 'Group ' + index,
    children: [{
      path: 'users', title: 'Users', component: 'system/user/index',
      permissions: ['list', 'create', 'update', 'delete'].map(name => ({ name, permission: index + ':' + name }))
    }]
  }))
  const pages = collectPages(menus)
  assert.equal(pages.length, 500)
  assert.deepEqual(collectRedirects(menus).map(item => item.to), pages.map(item => item.path))
  const permissions = pages.flatMap(page => page.permissions.map(item => item.permission))
  assert.equal(new Set(permissions).size, 2000)
  assert.ok(permissions.every(permission => can({ permissions }, permission)))
  assert.equal(can({ permissions }, 'unknown'), false)

  const tabs = new Set(pages.slice(0, 100).map(page => page.path))
  let recent = []
  for (let index = 0; index < 1000; index++) {
    const active = pages[index % tabs.size].path
    recent = cacheOrder(recent, active, tabs, 10)
    assert.equal(recent[0], active)
    assert.equal(new Set(recent).size, Math.min(index + 1, 11))
    assert.ok(recent.length <= 11)
  }
  assert.deepEqual(cacheOrder(recent, '/dashboard', new Set(), 10), ['/dashboard'])
})
