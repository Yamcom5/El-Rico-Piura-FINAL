import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Activity, ArrowLeft, HeartPulse, Timer } from 'lucide-react'
import { AuditFindings, AuditPanel, AuditStatus } from '@/components/v2/admin/audit/audit-ui'
import { AuditHistory } from '@/components/v2/admin/audit/history'
import { RunAuditCheck } from '@/components/v2/admin/audit/run-check'
import { Phase2Results } from '@/components/v2/admin/audit/phase2-results'
import { StatCard } from '@/components/v2/admin/stat-card'
import { requireAuditPage } from '@/lib/audit/access'
import { findings } from '@/lib/audit/baseline'
import { allowsFullAudit, getAuditConfiguration, getObservedEnvironment } from '@/lib/audit/config'
import { parseAuditFilters } from '@/lib/audit/filters'
import { audits, phase2Checks, resultLabels } from '@/lib/audit/registry'
import { getAuditHistory, getPhase2Summary } from '@/lib/audit/storage'

export default async function AuditDetail({ params, searchParams }: {
  params: Promise<{ auditId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAuditPage()
  const { auditId } = await params
  const audit = audits.find(({ id }) => id === auditId)
  if (!audit) notFound()
  const query = await searchParams
  const filters = parseAuditFilters(query, audit.id)
  const check = phase2Checks.find(({ auditId }) => auditId === audit.id)
  const [history, summary] = await Promise.all([
    getAuditHistory(filters),
    check ? getPhase2Summary(check.auditId, getObservedEnvironment()) : null,
  ])
  const target = getAuditConfiguration()?.target
  const latestAvailability = audit.id === 'availability' && history.kind === 'ready'
    ? history.history.runs[0]?.observations.filter((item) => 'signal' in item) : undefined
  const application = latestAvailability?.find((item) => item.signal === 'application')
  const health = latestAvailability?.find((item) => item.signal === 'health')

  return (
    <div className="space-y-6">
      <Link className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-ink)]" href="/admin/audit" prefetch={false}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Centro de Auditoría
      </Link>
      <header className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6 sm:p-8">
        <h1 className="text-3xl sm:text-4xl">{audit.title}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{audit.scope}</p>
      </header>
      <AuditPanel title="Comprobaciones">
        <div className="space-y-3 p-5 text-sm">
          {audit.id === 'availability' ? (
            <>
              <p>Consulta la portada y el endpoint de salud por separado. El resultado describe lo observado desde este punto de monitoreo.</p>
              <p className="break-all text-[var(--muted)]">
                {target ? `${target.environment === 'produccion' ? 'Producción' : 'Aislado'} · ${target.origin}` : 'Configura el almacén para habilitar la ejecución.'}
              </p>
              <RunAuditCheck enabled={!!target && history.kind === 'ready'} />
            </>
          ) : check ? (
            <>
              <p>Ejecuta los controles y consulta sus criterios, cobertura y evidencias en los resultados.</p>
              {audit.id === 'logs' && <p><code>audit_logs</code> conserva actividad histórica, pero su procedencia no está acreditada para todos los eventos.</p>}
              {audit.id === 'integrity' && <p>Culqi y los servicios externos pendientes siguen sin implementación operativa; ninguna comprobación genera cargos.</p>}
              {history.kind === 'not-configured' && (
                <p className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4 text-[var(--muted)]">
                  El almacén exclusivo de auditoría aún no está configurado en este ambiente. La ejecución y el historial se habilitarán cuando esté disponible; las fuentes de negocio permanecen en solo lectura.
                </p>
              )}
              <RunAuditCheck check={check} enabled={history.kind === 'ready' && !!summary}
                allowFull={check.auditId === 'database' && allowsFullAudit()} />
            </>
          ) : (
            <>
              <AuditStatus status="no-implementado" />
              <p className="text-[var(--muted)]">Comprobación automatizada pendiente.</p>
            </>
          )}
        </div>
      </AuditPanel>
      {audit.id === 'availability' && <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Portada observada" value={application?.httpStatus == null ? '—' : `HTTP ${application.httpStatus}`}
          detail={application ? resultLabels[application.status] : 'Sin ejecución para estos filtros'} icon={Activity} />
        <StatCard label="Endpoint de salud" value={health?.httpStatus == null ? '—' : `HTTP ${health.httpStatus}`}
          detail={health ? resultLabels[health.status] : 'Sin ejecución para estos filtros'} icon={HeartPulse} />
        <StatCard label="Respuesta de portada" value={application ? `${application.durationMs} ms` : '—'}
          detail="Sondeo puntual desde el punto de observación" icon={Timer} />
      </div>}
      {check && <Phase2Results summary={summary} auditId={audit.id} />}
      <AuditFindings items={findings.filter(({ audits: ids }) => ids.includes(audit.id))} />
      <AuditHistory data={history} filters={filters} auditId={audit.id} activeRun={typeof query.run === 'string' ? query.run : undefined} />
    </div>
  )
}
