import type { AuditEvidence } from './model'

type SourceResult<Source extends string, T> =
  | { kind: 'available'; data: T; evidence: AuditEvidence<Source> & { reference: string } }
  | { kind: 'unavailable'; reason: 'not-configured' | 'not-authorized' | 'out-of-retention' | 'upstream-error' }

export interface AuditSourceAdapters {
  supabase: {
    readAdvisor(area: 'security' | 'performance'): Promise<SourceResult<'supabase', readonly { rule: string; count: number }[]>>
    readSchemaSummary(): Promise<SourceResult<'supabase', { tables: number; withRls: number; migrations: number }>>
    readBackupSummary(): Promise<SourceResult<'supabase', { latestBackupAt: string | null }>>
  }
  vercel: {
    readDeployment(): Promise<SourceResult<'vercel', { commit: string; state: string }>>
  }
  github: {
    readMain(): Promise<SourceResult<'github', { commit: string }>>
    readWorkflowRuns(): Promise<SourceResult<'github', readonly { commit: string; conclusion: string }[]>>
  }
}
