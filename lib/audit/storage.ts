import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { logWarn } from '@/lib/observability/logger'
import type { AvailabilityObservation } from './availability'
import { getAuditConfiguration } from './config'
import type { AuditFilters } from './filters'
import { phase2Observation, type Phase2Observation } from './phase2/observation'
import type { Phase2Check } from './registry'

const observationSchema = z.object({
  signal: z.enum(['application', 'health']),
  service: z.string(),
  url: z.string().url(),
  observedAt: z.string().datetime({ offset: true }),
  observedEnvironment: z.enum(['produccion', 'aislado']),
  source: z.literal('http'),
  scope: z.literal('Sondeo puntual'),
  httpStatus: z.number().int().nullable(),
  durationMs: z.number().int().nonnegative(),
  outcome: z.enum(['passed', 'http-failed', 'invalid-response', 'timeout', 'connection-error']),
  status: z.enum(['conforme', 'no-conforme', 'parcial', 'pendiente', 'no-implementado', 'no-aplicable']),
  criterion: z.string(),
  evidence: z.string(),
})

const historySchema = z.object({
  total: z.number().int().nonnegative(),
  filteredTotal: z.number().int().nonnegative(),
  runs: z.array(z.object({
    id: z.string().uuid(),
    audit_id: z.enum(['availability', 'access', 'security', 'database', 'logs', 'changes', 'integrity', 'compliance', 'performance', 'backup']),
    check_id: z.enum(['public-http', 'access-controls', 'security-controls', 'database-controls', 'log-controls', 'change-controls', 'integrity-controls', 'compliance-controls', 'performance-controls', 'backup-controls']),
    source: z.enum(['http', 'multiple']),
    execution_environment: z.enum(['local', 'demo']),
    observed_environment: z.enum(['produccion', 'aislado']),
    version: z.string().nullable(),
    created_at: z.string().datetime({ offset: true }),
    observations: z.array(z.union([observationSchema, phase2Observation])),
  })),
})

export type AuditHistory = z.infer<typeof historySchema>
const summarySchema = z.object({
  latest: z.object({
    id: z.string().uuid(), created_at: z.string().datetime({ offset: true }),
    observations: z.array(phase2Observation),
  }).nullable(),
  prior: z.array(phase2Observation),
})
export type Phase2Summary = z.infer<typeof summarySchema>
type AuditConfiguration = NonNullable<ReturnType<typeof getAuditConfiguration>>

function auditStorage(config: AuditConfiguration) {
  return createClient(config.storageOrigin, config.storageKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000) }) },
  })
}

export async function getAuditHistory(filters: AuditFilters) {
  const config = getAuditConfiguration()
  if (!config) return { kind: 'not-configured' } as const

  try {
    const client = auditStorage(config)
    const args = {
      p_audit: filters.audit ?? null, p_status: filters.status ?? null,
      p_environment: filters.environment ?? null, p_source: filters.source ?? null,
      p_from: filters.from ?? null, p_through: filters.through ?? null, p_offset: (filters.page - 1) * 10,
    }
    let { data, error } = await client.rpc('audit_center_list_checks', { ...args, p_priority: filters.priority ?? null })
    if (error?.code === 'PGRST202' && !filters.priority) {
      ;({ data, error } = await client.rpc('audit_center_list_runs', args))
    }
    const result = historySchema.safeParse(data)
    if (!error && result.success) return { kind: 'ready', history: result.data } as const
  } catch {}
  logWarn('audit.history.unavailable', { message: 'No se pudo leer el historial de auditoría.' })
  return { kind: 'unavailable' } as const
}

export async function getPhase2Summary(audit: Phase2Check['auditId'], environment: 'aislado' | 'produccion') {
  const config = getAuditConfiguration()
  if (!config) return null
  try {
    const { data, error } = await auditStorage(config).rpc('audit_center_latest_results', {
      p_audit: audit, p_environment: environment,
    })
    return error ? null : summarySchema.parse(data)
  } catch { return null }
}

export async function startPhase2Run(config: AuditConfiguration, id: string, check: Phase2Check, environment: 'aislado' | 'produccion') {
  const { data, error } = await auditStorage(config).rpc('audit_center_start_check', {
    p_id: id, p_check: check.id, p_environment: environment,
  })
  if (error || typeof data !== 'boolean') throw new Error('Audit storage did not confirm the reservation.')
  return data
}

export async function savePhase2Run(config: AuditConfiguration, id: string, actor: string, check: Phase2Check, observations: Phase2Observation[]) {
  const { data, error } = await auditStorage(config).rpc('audit_center_save_checks', {
    p_id: id, p_actor: actor, p_check: check.id, p_execution_environment: config.executionEnvironment,
    p_observed_environment: observations[0].observedEnvironment, p_version: config.version, p_observations: observations,
  })
  if (error || data !== id) throw new Error('Audit storage did not confirm the execution.')
}

export async function saveAuditRun(config: AuditConfiguration, id: string, actor: string, observations: AvailabilityObservation[]) {
  const { data, error } = await auditStorage(config).rpc('audit_center_save_run', {
    p_id: id, p_actor: actor, p_execution_environment: config.executionEnvironment,
    p_observed_environment: config.target.environment, p_version: config.version, p_observations: observations,
  })
  if (error || data !== id) throw new Error('Audit storage did not confirm the execution.')
}
