import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { runObservedQuery } from './observed-query.mjs'

const { collectDatabase } = await import('../../lib/audit/phase2/database.ts')
const query = (sql, params = []) => runObservedQuery(createHash('sha256').update(sql).digest('hex'), params)
const scope = { full: true, from: '2025-01-01T00:00:00.000Z', through: '2100-01-01T00:00:00.000Z' }

for (const profile of ['valid', 'inconsistent', 'empty']) {
  process.env.AUDIT_TEST_DATASET = profile
  const observations = await collectDatabase(query, scope, 'complete')
  const status = (id) => observations.find((observation) => observation.id === id)?.status
  assert.equal(observations.length >= 10, true)
  assert.notEqual(status('inventory'), 'pendiente')
  if (profile === 'valid') {
    assert.equal(status('quantities'), 'conforme')
    assert.equal(status('totals'), 'conforme')
    assert.notEqual(status('prices'), 'no-conforme')
  }
  if (profile === 'inconsistent') {
    for (const id of ['duplicates', 'orphans', 'required', 'prices', 'quantities', 'totals', 'allowed-values']) {
      assert.equal(status(id), 'no-conforme', id)
    }
  }
  if (profile === 'empty') {
    for (const id of ['duplicates', 'orphans', 'required', 'prices', 'quantities', 'totals', 'allowed-values']) {
      assert.equal(status(id), 'pendiente', id)
    }
  }
  console.log(`PostgreSQL aislado · conjunto ${profile} verificado.`)
}

process.env.AUDIT_TEST_DATASET = 'inconsistent'
process.env.AUDIT_TEST_LIMITED_ROLE = '1'
const limited = await collectDatabase(query, scope, 'visible')
assert.equal(limited.find(({ id }) => id === 'prices')?.status, 'pendiente')
assert.equal(limited.some(({ status }) => status === 'conforme'), false)
const offline = await collectDatabase(undefined, scope, 'visible')
assert.equal(offline.every(({ status }) => status === 'pendiente'), true)
console.log('Permisos insuficientes y fuente ausente verificados en aislamiento.')
