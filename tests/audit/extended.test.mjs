import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectExtended, extendedStatements } from '../../lib/audit/phase2/extended.ts'

const context = (query) => ({ query, environment: 'aislado', from: '2026-11-03T00:00:00Z', signal: AbortSignal.timeout(5000) })

test('los siete módulos disponen de comprobaciones y no inventan una fuente ausente', async () => {
  for (const audit of ['logs', 'changes', 'integrity', 'compliance', 'performance', 'backup']) {
    const results = await collectExtended(audit, context(undefined))
    assert.ok(results.length > 0, audit)
    assert.ok(results.every((result) => result.id && result.criterion && result.evidence))
  }
})

test('logs e integridad distinguen muestras vacías e incidencias visibles', async () => {
  const empty = async () => [{ evaluated: 0, flagged: 0, invalid: 0, orphaned: 0 }]
  const logs = await collectExtended('logs', context(empty))
  const integrity = await collectExtended('integrity', context(empty))
  assert.equal(logs[0].status, 'pendiente')
  assert.equal(integrity[0].status, 'pendiente')

  const invalid = async (sql) => sql === extendedStatements[2]
    ? [{ evaluated: 5, invalid: 2, orphaned: 1 }]
    : [{ evaluated: 5, flagged: 1, unattributed: 0, with_changes: 2 }]
  const results = await collectExtended('integrity', context(invalid))
  assert.equal(results[0].status, 'no-conforme')
  assert.equal(results[0].classification, 'advertencia')
  assert.equal(results[1].status, 'pendiente')
})

test('un padre oculto por RLS no se presenta como incumplimiento confirmado', async () => {
  const query = async () => [{ evaluated: 5, invalid: 0, orphaned: 1 }]
  const [result] = await collectExtended('integrity', context(query))
  assert.equal(result.status, 'parcial')
  assert.equal(result.classification, 'advertencia')
})
