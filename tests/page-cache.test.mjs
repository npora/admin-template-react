import test from 'node:test'
import assert from 'node:assert/strict'
import { cacheOrder, pageCacheLimit } from '../src/layout/page-cache.ts'
import { fieldsChanged } from '../src/utils/fields-changed.ts'

test('page cache defaults to ten and accepts a zero limit', () => {
  for (const invalid of [undefined, '', '   ', '0.5', '-2', '100e1', 'Infinity', '9007199254740992']) {
    assert.equal(pageCacheLimit(invalid), 10)
  }
  assert.equal(pageCacheLimit('0'), 0)
  assert.equal(pageCacheLimit(' 5 '), 5)
})

test('120 tabs retain only the current page and the most recent eligible inactive pages', () => {
  const tabs = new Set(Array.from({ length: 120 }, (_, i) => '/page/' + i))
  let recent = []
  for (const path of tabs) recent = cacheOrder(recent, path, tabs, pageCacheLimit())
  assert.deepEqual(recent, [...tabs].slice(-11).reverse())
  recent = cacheOrder(recent, '/page/109', tabs, 10)
  recent = cacheOrder(recent, '/uncached', tabs, 10)
  assert.equal(recent[1], '/page/109')
  assert.equal(recent.includes('/page/110'), false)
  assert.equal(tabs.size, 120)
  tabs.delete('/page/109')
  recent = cacheOrder(recent, '/page/119', tabs, 10)
  assert.equal(recent.includes('/page/109'), false)
  assert.equal(recent.includes('/page/110'), false)
  assert.equal(recent.includes('/uncached'), false)
  assert.deepEqual(cacheOrder(recent, '/another', tabs, 0), ['/another'])
})

test('form guard compares editable fields, restored values and arrays without storing credentials', () => {
  const record = { id: 1, name: 'Admin', status: 0, enabled: false, mobile: null, roles: [1,2] }
  assert.equal(fieldsChanged(record, { name: 'Admin', mobile: '', roles: [1,2] }), false)
  for (const edit of [{name: ''}, {status: null}, {enabled: true}, {roles:[1]}, {roles:[1,3]}]) {
    assert.equal(fieldsChanged(record, edit), true)
  }
})
