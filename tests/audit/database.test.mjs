import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { collectDatabase, databaseStatements } from '../../lib/audit/phase2/database.ts'

const scope = { full: false, from: '2026-11-01T00:00:00.000Z', through: '2026-12-01T00:00:00.000Z' }
const catalog = {
  table_name: 'products', rls_active: false, table_select: true,
  columns: [{ name: 'id', readable: true, required: true }, { name: 'price', readable: true, required: true }],
  constraints: [],
}

function source({ evaluated, invalid, hidden = false }) {
  return async (sql, parameters) => {
    assert.ok(databaseStatements.includes(sql), 'Every SQL statement must be in the fixed registry')
    if (sql.includes('pg_catalog.pg_class')) return [{ ...catalog, rls_active: hidden }]
    if (sql.includes('price < 0')) {
      assert.equal(parameters, undefined, 'Catalog tables without timestamps report full domain')
      return [{ evaluated, invalid }]
    }
    return [{ evaluated: 0, invalid: 0 }]
  }
}

describe('database audit coverage', () => {
  it('leaves data validation pending when no rows were evaluated', async () => {
    const results = await collectDatabase(source({ evaluated: 0, invalid: 0 }), scope, 'complete')
    assert.equal(results.find((item) => item.id === 'prices')?.status, 'pendiente')
  })

  it('retains a confirmed finding for bad values in visible rows', async () => {
    const results = await collectDatabase(source({ evaluated: 2, invalid: 1, hidden: true }), scope, 'visible')
    const prices = results.find((item) => item.id === 'prices')
    assert.equal(prices?.status, 'no-conforme')
    assert.equal(prices?.classification, 'confirmado')
    assert.match(prices.coverage, /filas visibles/)
  })

  it('cannot certify an incomplete query and keeps missing sources pending', async () => {
    const results = await collectDatabase(source({ evaluated: 3, invalid: 0 }), scope, 'complete')
    assert.equal(results.find((item) => item.id === 'prices')?.status, 'parcial')
    assert.ok((await collectDatabase(undefined, scope, 'visible')).every((item) => item.status === 'pendiente'))
  })

  it('uses positional date parameters and distinguishes the full analysis option', async () => {
    const columns = ['id', 'created_at', 'user_id', 'status', 'total', 'subtotal', 'discount', 'delivery_fee']
      .map((name) => ({ name, readable: true, required: true }))
    for (const full of [false, true]) {
      let calls = 0
      const results = await collectDatabase(async (sql, parameters) => {
        assert.ok(databaseStatements.includes(sql))
        if (sql.includes('pg_catalog.pg_class')) return [{ ...catalog, table_name: 'orders', columns }]
        if (sql.includes('$2')) {
          calls += 1
          assert.deepEqual(parameters, [full ? 1 : 0, scope.from, scope.through])
        }
        return [{ evaluated: 1, invalid: 0 }]
      }, { ...scope, full }, 'complete')
      assert.ok(calls > 0)
      const coverage = results.find((item) => item.id === 'totals').coverage
      assert.ok(coverage.includes(full ? 'Escaneo completo solicitado' : scope.from))
    }
  })

  it('does not classify a hidden parent as an orphan', async () => {
    const results = await collectDatabase(async (sql) => {
      if (sql.includes('pg_catalog.pg_class')) return [
        { ...catalog, columns: [...catalog.columns, { name: 'category_id', readable: true, required: true }] },
        { ...catalog, table_name: 'categories', rls_active: true },
      ]
      assert.doesNotMatch(sql, /not exists \(select 1 from public\.categories/)
      return [{ evaluated: 1, invalid: 0 }]
    }, scope, 'complete')
    assert.equal(results.find((item) => item.id === 'orphans').status, 'pendiente')
  })
})
