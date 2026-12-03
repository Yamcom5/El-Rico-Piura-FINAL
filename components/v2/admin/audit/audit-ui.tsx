import type { ReactNode } from 'react'
import { baseline, findings } from '@/lib/audit/baseline'
import { resultLabels, type AuditResultStatus } from '@/lib/audit/registry'
import { cn } from '@/lib/utils'

const statusStyle = {
  conforme: 'bg-emerald-50 text-emerald-800',
  'no-conforme': 'bg-red-50 text-red-800',
  parcial: 'bg-amber-50 text-amber-900',
  pendiente: 'bg-[var(--surface-2)] text-[var(--ink)]',
  'no-implementado': 'bg-[var(--surface-2)] text-[var(--muted)]',
  'no-aplicable': 'bg-[var(--surface-2)] text-[var(--muted)]',
}

export function AuditStatus({ status }: { status: AuditResultStatus }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-bold', statusStyle[status])}>
      {resultLabels[status]}
    </span>
  )
}

export function AuditPanel({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-6 overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
      <h2 className="border-b border-[var(--border-c)] px-5 py-4 font-display text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function AuditEvidence({ entries }: { entries: readonly string[] }) {
  return (
    <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
      {entries.map((entry) => <li className="break-words" key={entry}>{entry}</li>)}
    </ul>
  )
}

export function AuditFindings({ items }: { items: typeof findings }) {
  return (
    <AuditPanel title="Hallazgos históricos · Fase 0">
      <div className="space-y-1 border-b border-[var(--border-c)] px-5 py-4 text-sm text-[var(--muted)]">
        <p>Diagnóstico del <time dateTime={baseline.date}>3 de diciembre de 2026</time></p>
        <p>Repositorio <abbr title={baseline.repositorySha}>{baseline.repositorySha.slice(0, 7)}</abbr> · Despliegue <abbr title={baseline.deploymentSha}>{baseline.deploymentSha.slice(0, 7)}</abbr></p>
      </div>
      {items.length === 0 && <p className="p-5 text-sm text-[var(--muted)]">Sin hallazgos de la Fase 0 asociados a esta auditoría.</p>}
      <div className="divide-y divide-[var(--border-c)]">
        {items.map((item) => (
          <details className="px-5 py-4" key={item.id}>
            <summary className="cursor-pointer font-bold text-[var(--ink)]">
              <span className="mr-2 font-mono text-xs text-[var(--muted)]">{item.id}</span>
              {item.title}
              <span className="ml-2 inline-flex rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-xs">{item.priority}</span>
            </summary>
            <p className="mt-3 text-sm">{item.summary}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{item.source} · {item.environment}</p>
            <AuditEvidence entries={item.evidence} />
          </details>
        ))}
      </div>
    </AuditPanel>
  )
}
