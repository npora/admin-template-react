import test from 'node:test'
import assert from 'node:assert/strict'
import { loginDestination, collectPages, collectRedirects, normalizeRoutePath, routePathMatches } from '../src/router/menu.ts'

test('menu route paths normalize case and trailing slashes', () => {
  assert.equal(normalizeRoutePath('/System/User///'), '/system/user')
  assert.equal(routePathMatches('/system/user/', '/SYSTEM/USER'), true)
})

test('menu groups collapse one child unless alwaysShow is enabled', () => {
  const menus = [
    { path: '/system', title: 'System', children: [
      { path: 'user', title: 'Users', component: 'system/user/index' }
    ] },
    { path: '/reports', title: 'Reports', alwaysShow: true, children: [
      { path: 'daily', title: 'Daily', component: 'reports/daily/index', permissions: [{ name: 'Export', permission: 'report:export' }] }
    ] }
  ]
  const pages = collectPages(menus)
  assert.equal(pages[0].path, '/system/user')
  assert.equal(pages[0].section, undefined)
  assert.equal(pages[1].section, 'Reports')
  assert.deepEqual(pages[1].permissions, [{ name: 'Export', permission: 'report:export' }])
})

test('componentless menu groups redirect to first child and explicit redirect is resolved', () => {
  const redirects = collectRedirects([
    { path: '/system', title: 'System', children: [
      { path: 'user', title: 'Users', component: 'system/user/index' }
    ] },
    { path: '/settings', title: 'Settings', redirect: '../profile' }
  ])
  assert.deepEqual(redirects, [
    { path: '/system', to: '/system/user' },
    { path: '/settings', to: '/profile' }
  ])
})

test('unsafe menu paths are ignored', () => {
  const pages = collectPages([
    { path: '//external', title: 'External', component: 'system/user/index' },
    { path: '/unsafe\\path', title: 'Unsafe', component: 'system/user/index' },
    { path: '/valid', title: 'Valid', component: 'system/user/index' }
  ])
  assert.deepEqual(pages.map(({ path }) => path), ['/valid'])
})

test('login resumes local routes with filters and rejects invalid redirects', () => {
  const redirect = path => loginDestination('?redirect=' + encodeURIComponent(path))
  assert.equal(redirect('/system/user?q=1#active'), '/system/user?q=1#active')
  for (const path of ['//example.com', 'https://example.com', '/%2fexample.com', '/a/..//example.com', '/LOGIN/', '/%6cogin', '/%ff', '/a%5cb']) {
    assert.equal(redirect(path), '/dashboard')
  }
})
