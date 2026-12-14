import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { ApiError, isUnauthorizedError } from '../src/api/errors/ApiError.ts'
import { createAuthApi } from '../src/api/modules/auth.ts'
import { unwrapApiResponse } from '../src/api/protocol/response.ts'
import { createRequest } from '../src/api/request.ts'

const ok = data => ({ code: 0, message: 'success', data })

async function fixture(t, respond) {
  const calls = []
  const server = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    calls.push({ method: req.method, url: req.url, token: req.headers.authorization, json: text ? JSON.parse(text) : undefined })
    const { status = 200, body, headers } = respond(req.url, calls.length)
    res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
    res.end(JSON.stringify(body))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    server.closeAllConnections()
  })
  const request = createRequest('http://127.0.0.1:' + server.address().port + '/api')
  return { calls, request, api: createAuthApi(request) }
}

test('accepts null data but rejects incomplete responses and string success codes', () => {
  assert.equal(unwrapApiResponse(ok(null)), null)
  for (const response of [null, {}, { code: 0, message: '' }, { code: 0, data: 1 }, { ...ok(1), code: NaN }]) {
    assert.throws(() => unwrapApiResponse(response), { code: 'API_RESPONSE_INVALID' })
  }
  assert.throws(() => unwrapApiResponse({ ...ok(1), code: '0' }), { code: '0' })
  for (const code of [401, '401', 10002, '10002']) {
    assert.throws(() => unwrapApiResponse({ code, message: 'expired', data: null }), isUnauthorizedError)
  }
  assert.equal(isUnauthorizedError(new ApiError('expired', 401)), true)
  assert.equal(isUnauthorizedError(new Error('401')), false)
})

test('maps login throttling once and preserves the request body without credentials', async t => {
  const { api, calls } = await fixture(t, () => ({
    status: 429, headers: { 'Retry-After': '3' }, body: { code: 429, message: 'wait', data: null }
  }))
  const input = { username: 'test', password: 'test', rememberMe: false }
  const start = Date.now()
  await assert.rejects(api.login(input), error => error instanceof ApiError && error.status === 429 &&
    error.retryAt >= start + 3000 && error.retryAt <= Date.now() + 3000)
  assert.deepEqual(calls, [{ method: 'POST', url: '/api/auth/login', token: undefined, json: input }])
})

for (const status of [200, 404]) {
  test('falls back to the legacy session endpoints for a 404 with HTTP ' + status, async t => {
    const { calls, api } = await fixture(t, url => {
      if (url === '/api/auth/session') return { status, body: { code: '404', message: 'missing', data: null } }
      return { body: ok(url.endsWith('user') ? { id: 1 } : []) }
    })
    assert.deepEqual(await api.session('old'), { user: { id: 1 }, routes: [] })
    assert.deepEqual(calls.map(call => call.url).sort(), ['/api/auth/routes', '/api/auth/session', '/api/auth/user'])
    assert.ok(calls.every(call => call.token === 'Bearer old'))
  })
}

test('does not send stale or public credentials and propagates cancellation', async t => {
  const { api, calls } = await fixture(t, () => ({ body: ok(null) }))
  await assert.rejects(api.session('expired', AbortSignal.abort()), { code: 'ABORT_ERROR' })
  await api.logout('old')
  await api.login({ username: 'test', password: 'test', rememberMe: true })
  await api.session('new')
  assert.deepEqual(calls.map(call => call.token), ['Bearer old', undefined, 'Bearer new'])
})

test('retries authenticated reads twice while keeping query and never retries writes or business failures', async t => {
  const { request, calls } = await fixture(t, (url, index) => {
    if (url === '/api/business') return { body: { code: 503, message: 'blocked', data: null } }
    if (index === 3) return { body: ok([]) }
    return { status: 503, body: { code: 503, message: 'offline', data: null } }
  })
  const token = 'current'
  assert.deepEqual(await request('/list', { token, query: { page: 3 } }), [])
  assert.deepEqual(calls.map(call => call.url), Array(3).fill('/api/list?page=3'))
  for (const method of ['POST', 'PUT', 'DELETE']) {
    await assert.rejects(request('/write', { token, method }), { status: 503 })
  }
  await assert.rejects(request('/business', { token }), { status: 200, code: 503 })
  assert.deepEqual(calls.slice(3).map(call => call.method), ['POST', 'PUT', 'DELETE', 'GET'])
})

test('preserves an HTTP TOTP prompt and only applies Retry-After to a 429', async t => {
  const future = new Date(Date.now() + 120_000).toUTCString()
  const { api } = await fixture(t, (_, index) => ({
    status: index === 1 ? 401 : 429, headers: { 'Retry-After': index === 3 ? 'bad' : future },
    body: { code: '10003', message: 'OTP required', data: null }
  }))
  const input = { username: 'test', password: 'test', rememberMe: false }
  await assert.rejects(api.login(input), { status: 401, code: '10003', retryAt: 0 })
  await assert.rejects(api.login(input), { status: 429, retryAt: Date.parse(future) })
  await assert.rejects(api.login(input), { status: 429, retryAt: 0 })
})

test('aborting login or an old session does not dispatch follow-up requests', async t => {
  const { calls, api } = await fixture(t, () => ({ body: ok(null) }))
  await assert.rejects(api.login({ username: 'test', password: 'test', rememberMe: false }, AbortSignal.abort()),
    { code: 'ABORT_ERROR' })
  assert.equal(calls.length, 0)
  const controller = new AbortController()
  const fallback = createAuthApi(async (path, options) => {
    assert.equal(options.signal, controller.signal)
    assert.equal(path, '/auth/session')
    controller.abort()
    throw new ApiError('missing', 404)
  })
  await assert.rejects(fallback.session('old', controller.signal), { status: 404 })
})
