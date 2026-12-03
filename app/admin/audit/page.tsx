import Link from 'next/link'
import { ArrowRight, ClipboardList, FileWarning, History } from 'lucide-react'
import { AuditFindings, AuditPanel } from '@/components/v2/admin/audit/audit-ui'
import { AuditHistory } from '@/components/v2/admin/audit/history'
import { StatCard } from '@/components/v2/admin/stat-card'
import { requireAuditPage } from '@/lib/audit/access'
import { baseline, findings } from '@/lib/audit/baseline'
import { parseAuditFilters } from '@/lib/audit/filters'
import { audits, phase2Checks } from '@/lib/audit/registry'
import { getAuditHistory } from '@/lib/audit/storage'

const evidenceDate = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'UTC' })

export default async function AuditHome({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAuditPage()
  const filters = parseAuditFilters(await searchParams)
  const [data, recentHistory] = await Promise.all([
    getAuditHistory(filters),
    getAuditHistory({ page: 1 }),
  ])

  return (
    <div className="space-y-6">
      <header className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6 sm:p-8">
        <h1 className="text-3xl sm:text-4xl">Centro de Auditoría</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Consulta hallazgos, revisa sus evidencias y ejecuta las comprobaciones disponibles.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Auditorías" value={audits.length} icon={ClipboardList} />
        <StatCard label="Hallazgos de línea base" value={findings.length} icon={FileWarning} />
        <StatCard label="Ejecuciones guardadas" value={data.kind === 'ready' ? data.history.total : 'No disponible'} icon={History} />
      </div>
      <AuditPanel title="Auditorías">
        <ul className="divide-y divide-[var(--border-c)]">
          {audits.map((audit) => {
            const hasHistory = findings.some(({ audits: ids }) => ids.includes(audit.id))
            const latestRun = recentHistory.kind === 'ready'
              ? recentHistory.history.runs.find((run) => run.audit_id === audit.id) : undefined
            const executable = audit.id === 'availability' || phase2Checks.some(({ auditId }) => auditId === audit.id)
            const coverage = executable
              ? data.kind === 'ready' ? 'Comprobación disponible' : 'Preparada; requiere almacén de auditoría'
              : hasHistory ? 'Cobertura parcial' : 'Pendiente de implementación'
            const latestEvidence = latestRun
              ? { date: latestRun.created_at, label: 'Última ejecución' }
              : hasHistory ? { date: baseline.date, label: 'Línea base' } : null
            return (
              <li key={audit.id}>
                <Link href={`/admin/audit/${audit.id}`} prefetch={false}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-[var(--surface-2)] sm:grid-cols-[1fr_auto_auto]">
                  <span>
                    <span className="block font-bold text-[var(--ink)]">{audit.title}</span>
                    <span className="block text-sm text-[var(--muted)]">{audit.scope}</span>
                  </span>
                  <span className="row-start-2 text-xs text-[var(--muted)] sm:row-auto sm:text-right">
                    <span className="block font-bold">{coverage}</span>
                    {latestEvidence && <span>{latestEvidence.label} · <time dateTime={latestEvidence.date}>{evidenceDate.format(new Date(latestEvidence.date))}</time></span>}
                  </span>
                  <ArrowRight aria-hidden="true" className="col-start-2 row-start-1 h-4 w-4 text-[var(--brand)] sm:col-auto sm:row-auto" />
                </Link>
              </li>
            )
          })}
        </ul>
      </AuditPanel>
      <AuditFindings items={findings} />
      <AuditHistory data={data} filters={filters} />
    </div>
  )
}
