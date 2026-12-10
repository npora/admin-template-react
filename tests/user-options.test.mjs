import test from 'node:test'
import assert from 'node:assert/strict'
import { mapDepartmentOptions } from '../src/views/system/user/components/options.ts'

test('disables inactive departments recursively while retaining active departments', () => {
  const result = mapDepartmentOptions([
    { id: 1, name: 'Active', status: 1, children: [{ id: 2, name: 'Inactive child', status: 0 }] },
    { id: 3, name: 'Inactive', status: 0 }
  ])
  assert.equal(result[0].disabled, false)
  assert.equal(result[0].children?.[0].disabled, true)
  assert.equal(result[1].disabled, true)
})
