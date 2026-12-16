import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

const locale = name => new URL('../src/locales/' + name + '/', import.meta.url)
const files = name => readdirSync(locale(name)).filter(file => file.endsWith('.json')).sort()
const dictionary = (name, file) => JSON.parse(readFileSync(new URL(file, locale(name)), 'utf8'))
const params = text => new Set(text.match(/\{\w+\}/g) ?? [])

test('Chinese and English locale files, keys and interpolation names stay aligned', () => {
  assert.deepEqual(files('en-US'), files('zh-CN'))
  for (const file of files('zh-CN')) {
    const zh = dictionary('zh-CN', file)
    const en = dictionary('en-US', file)
    assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), file)
    for (const key of Object.keys(zh)) {
      const label = file + ' ' + key
      assert.ok(zh[key].trim(), label)
      // Chinese count classifiers have no standalone English equivalent.
      if (file !== 'ui.json' || !['metricUserUnit', 'metricItemUnit'].includes(key)) {
        assert.ok(en[key].trim(), label)
      }
      assert.deepEqual(params(zh[key]), params(en[key]), label)
    }
  }
})
