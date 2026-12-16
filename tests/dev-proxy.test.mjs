import test from 'node:test'
import assert from 'node:assert/strict'
import { loadConfigFromFile } from 'vite'

test('dev proxy preserves /api by default and supports legacy prefix removal', async t => {
  const { config } = await loadConfigFromFile({ command: 'serve', mode: 'development' })
  const keys = ['VITE_API_PREFIX', 'VITE_API_STRIP_PREFIX']
  const previous = keys.map(key => process.env[key])
  t.after(() => keys.forEach((key, i) => {
    if (previous[i] === undefined) delete process.env[key]
    else process.env[key] = previous[i]
  }))
  for (const [prefix, strip] of [['/api', 'false'], ['/v1.0', 'true']]) {
    process.env.VITE_API_PREFIX = prefix
    process.env.VITE_API_STRIP_PREFIX = strip
    const { config: entry } = await loadConfigFromFile({ command: 'serve', mode: 'development' })
    const [[pattern, proxy]] = Object.entries(entry.server.proxy)
    const path = prefix + '/auth/login?returnTo=%2Fapi'
    assert.match(path, new RegExp(pattern))
    assert.doesNotMatch(prefix + '-other', new RegExp(pattern))
    assert.equal(proxy.rewrite(path), strip === 'true' ? '/auth/login?returnTo=%2Fapi' : path)
    assert.equal(proxy.rewrite(prefix), strip === 'true' ? '/' : prefix)
  }
  assert.equal(config.server.port, 9000)
})
