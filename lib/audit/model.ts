import type { AuditResultStatus } from './registry'

export type ObservedEnvironment = 'produccion' | 'aislado'

export type AuditEvidence<Source extends string = string> = {
  source: Source
  observedAt: string
  observedEnvironment: ObservedEnvironment
  scope: string
  version?: string
}

export type AuditResult<Source extends string = string> = AuditEvidence<Source> & {
  status: AuditResultStatus
  criterion: string
  evidence: string
}
