import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { selectImpactSpecs } from '../../scripts/qa/run-impact-e2e.mjs'

const impactMap = JSON.parse(readFileSync(new URL('../e2e-impact-map.json', import.meta.url), 'utf8'))

test('selects multi-tag specs for a mapped Orders change', () => {
  const result = selectImpactSpecs(['src/lib/orders.ts'], impactMap)
  assert.equal(result.mode, 'focused')
  assert.ok(result.specs.includes('tests/e2e/order-autofill.spec.ts'))
  assert.ok(result.specs.includes('tests/e2e/order-cycle-summary.spec.ts'))
  assert.ok(result.specs.includes('tests/e2e/accessibility.spec.ts'))
  assert.ok(!result.specs.includes('tests/e2e/admin-new-report.spec.ts'))
})

test('falls back to full suite when any changed path is unmapped', () => {
  const result = selectImpactSpecs(['src/lib/orders.ts', 'new/unknown/file.ts'], impactMap)
  assert.equal(result.mode, 'full')
  assert.match(result.reason, /no valid impact rule/)
  assert.equal(result.specs.length, Object.keys(impactMap.specs).length)
})

test('falls back to full suite when no base diff is available', () => {
  const result = selectImpactSpecs([], impactMap)
  assert.equal(result.mode, 'full')
  assert.match(result.reason, /no changed paths/)
})

test('falls back to full suite when impact map metadata is invalid', () => {
  const result = selectImpactSpecs(['src/lib/orders.ts'], { ...impactMap, version: 99 })
  assert.equal(result.mode, 'full')
  assert.match(result.reason, /invalid/)
})
