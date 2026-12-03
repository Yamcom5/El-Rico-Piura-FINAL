import { createHash } from 'node:crypto'
import { registerHooks } from 'node:module'
import { observedDatabase, queryDatabase } from './postgres.mjs'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return nextResolve('data:text/javascript,export {}', context)
    if (context.parentURL?.includes('/lib/audit/phase2/') && specifier.startsWith('.') && !/\.\w+$/.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  },
})

async function loadRegistry() {
  const { databaseStatements } = await import('../../lib/audit/phase2/database.ts')
  const { controlStatements } = await import('../../lib/audit/phase2/access-security.ts')
  const all = [...Object.values(databaseStatements), ...Object.values(controlStatements)].flat(Infinity)
  return new Map(all.map((sql) => [createHash('sha256').update(sql).digest('hex'), sql]))
}

let registry

function asParameter(value) {
  if (value === null) return 'null'
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value)
  if (typeof value !== 'string' || value.length > 120 || value.includes('\0')) throw new Error('Parámetro de consulta aislada inválido.')
  return `E'${value.replaceAll('\\', '\\\\').replaceAll("'", "''")}'`
}

export async function runObservedQuery(id, args) {
  if (!/^[a-f0-9]{64}$/.test(id) || !Array.isArray(args) || args.length > 10) {
    throw new Error('Consulta de demostración inválida.')
  }
  registry ??= loadRegistry()
  const sql = (await registry).get(id)
  if (!sql) throw new Error('Consulta fuera del registro local.')
  const database = observedDatabase(process.env.AUDIT_TEST_DATASET)
  const dbRole = process.env.AUDIT_TEST_LIMITED_ROLE === '1' ? 'audit_observer_partial' : 'audit_observer'
  const preparedArgs = args.length ? `(${args.map(asParameter).join(', ')})` : ''
  const rows = JSON.parse(queryDatabase(`
    begin read only;
    set local role ${dbRole};
    set local statement_timeout = '3s';
    set local lock_timeout = '1s';
    prepare audit_observation as
      select coalesce(jsonb_agg(to_jsonb(observed)), '[]'::jsonb)
      from (select * from (${sql.trim().replace(/;$/, '')}) source_rows limit 501) observed;
    execute audit_observation${preparedArgs};
    rollback;
  `, database))
  if (!Array.isArray(rows) || rows.length > 500) throw new Error('El resultado excede el límite de filas.')
  return rows
}
