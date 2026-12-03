import type { AuditResultStatus } from '../registry'

export type ObservationDraft = {
  id: string
  title: string
  source: 'postgres' | 'auth' | 'advisor' | 'http' | 'test' | 'schema' | 'github' | 'vercel' | 'supabase'
  status: AuditResultStatus
  criterion: string
  evidence: string
  coverage?: string
  priority?: 'Crítica' | 'Alta' | 'Media' | 'Baja'
  classification?: 'confirmado' | 'advertencia'
  reference?: string
  metrics?: { label: string; value: string | number }[]
}

export type Query = (sql: string, params?: readonly (string | number | null)[]) => Promise<Record<string, unknown>[]>
