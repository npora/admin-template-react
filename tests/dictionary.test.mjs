import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDictCache, dictLookup } from '../src/hooks/dict-cache.ts'
import { getDictOptions, dictColors } from '../src/api/modules/dict.ts'

const options = [{ value: '0', label: 'Notice', tagType: 'primary' }]
const unexpected = () => assert.fail('Unexpected dictionary error')

test('business dictionary reads use the current credential and signal independently from management permissions', async () => {
  const { signal } = new AbortController()
  const request = async (path, init) => {
    assert.equal(path, '/system/dictionaries/sys_notice_type')
    assert.deepEqual(init, { token: 'fixture', signal })
    return options
  }
  assert.equal(await getDictOptions(request, 'sys_notice_type', 'fixture', signal), options)
})

test('numeric zero matches string keys and unknown historical values stay visible', () => {
  const { getOption, getLabel } = dictLookup(options)
  assert.equal(getOption(0), options[0])
  assert.equal(getLabel('0'), 'Notice')
  assert.equal(getLabel('retired'), 'retired')
  assert.equal(getLabel(42), '42')
  for (const empty of ['', null, undefined]) assert.equal(getLabel(empty), '—')
  assert.deepEqual(dictColors, { primary: 'blue', success: 'success', warning: 'warning', danger: 'error', info: 'default' })
})

test('rejects unsafe codes, coalesces reads and expires after five minutes', async () => {
  let time = 0
  let calls = 0
  const cache = createDictCache(async () => { calls++; return options }, unexpected, () => time)
  for (const code of ['', 'A', '1a', '../x', 'a/b', 'a'.repeat(65)]) assert.deepEqual(await cache.load(code), [])
  assert.equal(calls, 0)
  const first = cache.load('a')
  assert.equal(cache.snapshot('a').loading, true)
  assert.equal(cache.load('a'), first)
  assert.equal(await first, options)
  time = 299999
  assert.equal(await cache.load('a'), options)
  assert.equal(calls, 1)
  time++
  await cache.load('a')
  assert.equal(calls, 2)
})

test('force refresh supersedes stale errors and invalidation aborts old session results', async () => {
  const requests = []
  const cache = createDictCache((code, signal) => new Promise((resolve, reject) =>
    requests.push({ resolve, reject, signal })), unexpected)
  const old = cache.load('a')
  await Promise.resolve()
  const fresh = cache.load('a', true)
  await Promise.resolve()
  assert.equal(requests[0].signal.aborted, true)
  requests[0].reject(new Error('late failure'))
  assert.deepEqual(await old, [])
  assert.equal(cache.snapshot('a').loading, true)
  cache.invalidate()
  assert.equal(requests[1].signal.aborted, true)
  requests[1].resolve(options)
  assert.deepEqual(await fresh, [])
  assert.equal(cache.snapshot('a').revision, 1)
  assert.deepEqual(cache.snapshot('a').options, [])
})

test('stores are session-scoped, notify only subscribed keys and retry after failure', async () => {
  const error = new Error('unavailable')
  const errors = []
  const first = createDictCache(async () => {
    if (!errors.length) throw error
    return options
  }, e => errors.push(e))
  const second = createDictCache(async () => [], unexpected)
  let notifications = 0
  const unsubscribe = first.subscribe('a', () => notifications++)
  await first.load('a')
  assert.equal(first.snapshot('a').error, error)
  assert.deepEqual(errors, [error])
  await first.load('a')
  assert.equal(first.snapshot('a').error, null)
  assert.equal(first.snapshot('a').options, options)
  assert.deepEqual(await second.load('a'), [])
  await first.load('b')
  assert.equal(notifications, 4)
  unsubscribe()
  first.invalidate()
  assert.equal(notifications, 4)
  assert.deepEqual(first.snapshot('a').options, [])
})

test('entry 101 evicts the oldest pending request without accepting its late response', async () => {
  let finish
  let oldSignal
  const cache = createDictCache((code, signal) => {
    if (code !== 'first') return Promise.resolve(options)
    oldSignal = signal
    return new Promise(resolve => { finish = resolve })
  }, unexpected)
  const old = cache.load('first')
  for (let i = 0; i < 99; i++) await cache.load('k' + i)
  assert.equal(oldSignal.aborted, false)
  await cache.load('last')
  assert.equal(oldSignal.aborted, true)
  finish(options)
  assert.deepEqual(await old, [])
  assert.deepEqual(cache.snapshot('first').options, [])
  assert.equal(cache.snapshot('last').options, options)
})
