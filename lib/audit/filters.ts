import { audits, auditSources, resultLabels, type AuditId, type AuditResultStatus } from './registry'

export type AuditFilters = {
  audit?: AuditId
  status?: AuditResultStatus
  environment?: 'produccion' | 'aislado'
  source?: keyof typeof auditSources
  priority?: 'Crítica' | 'Alta' | 'Media' | 'Baja'
  from?: string
  through?: string
  page: number
}

type Query = Record<string, string | string[] | undefined>

function date(value: Query[string]) {
  if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return undefined
  const parsed = new Date(value)
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value ? value : undefined
}

export function parseAuditFilters(query: Query, audit?: AuditId): AuditFilters {
  const page = typeof query.page === 'string' && /^\d{1,4}$/.test(query.page) ? Number(query.page) : 1
  return {
    audit: audit ?? audits.find(({ id }) => id === query.audit)?.id,
    status: typeof query.status === 'string' && Object.hasOwn(resultLabels, query.status)
      ? query.status as AuditResultStatus : undefined,
    environment: query.environment === 'produccion' || query.environment === 'aislado' ? query.environment : undefined,
    source: typeof query.source === 'string' && Object.hasOwn(auditSources, query.source)
      ? query.source as keyof typeof auditSources : undefined,
    priority: query.priority === 'Crítica' || query.priority === 'Alta' || query.priority === 'Media' || query.priority === 'Baja'
      ? query.priority : undefined,
    from: date(query.from),
    through: date(query.through),
    page: Math.min(Math.max(page, 1), 1000),
  }
}

export function historyPageLink(base: string, filters: AuditFilters, page: number) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined) query.set(key, String(value))
  }
  return `${base}?${query}#historial`
}
