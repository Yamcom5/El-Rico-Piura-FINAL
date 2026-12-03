import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolvePhase2Scope } from '../../lib/audit/phase2/scope.ts'

test('la ventana de 30 días usa límites UTC y análisis completo requiere autorización', () => {
  const now = new Date('2026-12-03T15:12:00Z')
  assert.deepEqual(resolvePhase2Scope('window', false, now), {
    full: false, from: '2026-11-03T15:12:00.000Z', through: '2026-12-03T15:12:00.000Z',
  })
  assert.equal(resolvePhase2Scope('full', false, now), null)
  assert.equal(resolvePhase2Scope('full', true, now).full, true)
})
