import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const source = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8')

test('password form follows the signed-in account authenticator status', () => {
  const component = source('../src/components/AccountSecurity/PasswordForm.tsx')
  assert.match(component, /request<\{ available: boolean; enabled: boolean \}>\('\/auth\/totp'/)
  assert.match(component, /setStatusResult\(\{ token, attempt: statusAttempt, enabled: status\.enabled \}\)/)
  assert.match(component, /const totpRequired = Boolean\(showTotp && statusReady && statusResult\?\.enabled\)/)
  assert.match(component, /\{ required: true, message: t\('enterAuthenticatorCode'\) \}/)
  assert.match(component, /statusAttempt/)
})

test('profile exposes restore defaults and protects local profile mutations', () => {
  const component = source('../src/views/profile/index.tsx')
  assert.match(component, /<Button onClick=\{resetPreferences\}>\{t\('restoreDefaults'\)\}<\/Button>/)
  assert.match(component, /update\(preferenceDefaults\)/)
  assert.match(component, /Modal\.confirm\(/)
  assert.match(component, /loading=\{saving\}/)
  assert.match(component, /localStorage\.setItem\(key, JSON\.stringify\(details\)\)/)
})

test('authenticator status can be retried and enabled accounts remain manageable', () => {
  const component = source('../src/components/AccountSecurity/Authenticator.tsx')
  assert.match(component, /setAttempt\(value=>value\+1\)/)
  assert.match(component, /if\(!status\.available&&!status\.enabled\)/)
})

test('session list can refresh after loading and keeps a named section', () => {
  const component = source('../src/components/SessionList/index.tsx')
  assert.match(component, /aria-label=\{t\('profile:sessions'\)\}/)
  assert.match(component, /<Button disabled=\{busy\} loading=\{loading\} onClick=\{refresh\}>\{t\('refresh'\)\}/)
  assert.match(component, /setAttempt\(value=>value\+1\)/)
})

test('forgot-password feedback uses translation keys', () => {
  const component = source('../src/views/forgot-password/index.tsx')
  assert.match(component, /t\('tryAgain'\)/)
  assert.match(component, /t\('enterConfirmPassword'\)/)
  assert.doesNotMatch(component, /暂时无法连接服务|请确认新密码/)
})
