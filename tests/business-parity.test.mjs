import test from 'node:test'
import assert from 'node:assert/strict'
import { managementPayload, parseQuery, branchIds, requiredRules } from '../src/components/ManagementPage/model.ts'
import { permissionTree } from '../src/views/system/user/components/permission-tree.ts'
import { profileKey, readDetails, validAvatar } from '../src/views/profile/model.ts'

test('menu requests keep all required switches even when not mounted and omit unrelated row fields', () => {
  const fields = [
    { name: 'parentId' }, { name: 'title' }, { name: 'routeQuery', json: true },
    { name: 'visible', initial: true }, { name: 'alwaysShow', initial: false },
    { name: 'keepAlive', initial: false }, { name: 'fixedTab', initial: false },
    { name: 'sortOrder', initial: 0 }
  ]
  assert.deepEqual(managementPayload(fields, {
    id: 1, parentId: 0, title: ' Test ', routeQuery: '{"size":3,"tab":"open","show":false}', visible: false, sortOrder: null
  }), {
    parentId: null, title: 'Test', routeQuery: { size: 3, tab: 'open', show: false },
    visible: false, alwaysShow: false, keepAlive: false, fixedTab: false, sortOrder: 0
  })
  for (const raw of ['[]', '{"n":1e999}', '{"__proto__":1}', '{"nested":[]}', '5']) {
    assert.throws(() => parseQuery(raw))
  }
})

test('permission preview keeps descendants and orphan roots in server order without mutating inputs', () => {
  const rows = [{ id: 3, parentId: 2 }, { id: 1, parentId: null }, { id: 2, parentId: 1 }, { id: 4, parentId: 42 }]
  const tree = permissionTree(rows)
  assert.deepEqual(tree.map(row => row.id), [1, 4])
  assert.deepEqual(branchIds(tree), [1, 2])
  assert.equal(tree[0].children[0].children[0].id, 3)
  assert.equal(rows[1].children, undefined)
})

test('local personal details are scoped by account, trimmed and validated before use', () => {
  assert.notEqual(profileKey({ id: 1, username: 'a' }), profileKey({ id: 1, username: 'b' }))
  const defaults = { displayName: 'A', email: '', bio: '', mobile: '', avatar: '' }
  for (const avatar of ['https://', 'https://user@example.org/a', 'data:image/png,abc']) {
    assert.equal(validAvatar(avatar), false)
    assert.equal(readDetails(JSON.stringify({ ...defaults, avatar }), defaults), defaults)
  }
  assert.equal(readDetails('{', defaults), defaults)
  assert.equal(readDetails(JSON.stringify({ ...defaults, displayName: ' B ' }), defaults).displayName, 'B')
})

test('optional menu controls avoid implicit string rules and button parent IDs validate as numbers', () => {
  for (const kind of ['switch', 'number', 'select']) assert.deepEqual(requiredRules(kind, undefined), [])
  assert.equal(requiredRules('number', true)[0].type, 'number')
  assert.equal(requiredRules('switch', true)[0].type, 'boolean')
  assert.equal(requiredRules(undefined, true)[0].whitespace, true)
})
