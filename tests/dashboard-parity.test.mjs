import test from 'node:test'
import assert from 'node:assert/strict'
import { getDashboardEntries } from '../src/views/dashboard/entries.ts'

const page = (component, path = `/${component}`) => ({ path, title: component, component, hidden: false })

test('dashboard shortcuts follow only the pages made visible by the router', () => {
  const entries = getDashboardEntries([
    page('system/menu/index'),
    page('system/user/index'),
    page('system/department/index')
  ])
  assert.deepEqual(entries.map(({ component }) => component), [
    'system/user/index', 'system/department/index', 'system/menu/index'
  ])
})

test('dashboard omits unavailable role shortcuts', () => {
  assert.deepEqual(getDashboardEntries([]), [])
})
