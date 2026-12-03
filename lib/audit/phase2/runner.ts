import 'server-only'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { getObservedEnvironment } from '../config'
import type { Phase2Check } from '../registry'
import { collectAccess, collectSecurity } from './access-security'
import { collectDatabase } from './database'
import { collectExtended, extendedStatements } from './extended'
import { phase2Observation } from './observation'
import { controlStatements } from './access-security'
import { databaseStatements } from './database'
import type { resolvePhase2Scope } from './scope'
import type { Query } from './types'

const resultRows = z.object({ rows: z.array(z.record(z.unknown())).max(150) })
const allowedStatements = new Set<string>([...controlStatements, ...databaseStatements, ...extendedStatements])

function managementReadOnlyQuery(environment: ReturnType<typeof getObservedEnvironment>, signal: AbortSignal): Query | undefined {
  const token = process.env.AUDIT_SUPABASE_DATABASE_READ_TOKEN ?? process.env.AUDIT_SUPABASE_READ_TOKEN
  if (environment !== 'produccion' || !token ||
      process.env.AUDIT_SUPABASE_PROJECT_REF !== 'wlsgdsadtgmxcqkomyuv') return
  const endpoint = 'https://api.supabase.com/v1/projects/wlsgdsadtgmxcqkomyuv/database/query/read-only'
  return async (sql, params = []) => {
    if (!allowedStatements.has(sql) || params.length > 10 ||
        params.some((value) => typeof value === 'string' && value.length > 120)) {
      throw new Error('Audit query is outside the fixed read-only registry.')
    }
    const response = await fetch(endpoint, {
      method: 'POST', cache: 'no-store', redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: sql, parameters: params }),
    })
    if (!response.ok) throw new Error('Read-only catalog unavailable.')
    const payload: unknown = await response.json()
    const rows = Array.isArray(payload) ? payload : payload && typeof payload === 'object'
      ? ('result' in payload ? payload.result : 'rows' in payload ? payload.rows : undefined)
      : undefined
    return z.array(z.record(z.unknown())).max(150).parse(rows)
  }
}

function observedQuery(environment: ReturnType<typeof getObservedEnvironment>, signal: AbortSignal): Query | undefined {
  const value = process.env.AUDIT_OBSERVED_QUERY_URL
  const token = process.env.AUDIT_OBSERVED_QUERY_TOKEN
  if (!value || !token) return managementReadOnlyQuery(environment, signal)
  let url: URL
  try { url = new URL(value) } catch { return }
  if (url.username || url.password || url.hash || url.search) return
  if (environment === 'aislado') {
    if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return
  } else if (url.protocol !== 'https:') return

  return async (sql, params = []) => {
    const response = await fetch(url, {
      method: 'POST', cache: 'no-store', redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ id: createHash('sha256').update(sql).digest('hex'), params }),
    })
    if (!response.ok) throw new Error('Observed query unavailable')
    return resultRows.parse(await response.json()).rows
  }
}

export async function runPhase2Check(check: Phase2Check, scope: NonNullable<ReturnType<typeof resolvePhase2Scope>>) {
  const signal = AbortSignal.timeout(45_000)
  const environment = getObservedEnvironment()
  const visibility = process.env.AUDIT_OBSERVED_VISIBILITY === 'complete' ? 'complete' : 'visible'
  const query = observedQuery(environment, signal)
  const options = { environment, visibility, signal } as const
  const drafts = check.auditId === 'access' ? await collectAccess(query, options)
    : check.auditId === 'security' ? await collectSecurity(query, options)
    : check.auditId === 'database' ? await collectDatabase(query, scope, visibility)
    : await collectExtended(check.auditId, { query, environment, from: scope.from, signal })
  const observedAt = new Date().toISOString()
  const coveredScope = check.auditId !== 'database' ? 'Controles configurados'
    : scope.full ? 'Tabla completa autorizada' : `Ventana de 30 días UTC · ${scope.from} a ${scope.through}`
  return z.array(phase2Observation).min(1).max(25).parse(drafts.map((draft) => ({
    ...draft, observedAt, observedEnvironment: environment, scope: coveredScope,
    synthetic: draft.status !== 'pendiente' && (environment === 'aislado' || draft.source === 'test'),
  })))
}
