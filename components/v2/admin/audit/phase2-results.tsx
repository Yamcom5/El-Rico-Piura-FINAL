import { Activity, ClipboardList, Database, FileWarning, Gauge, History, KeyRound, LockKeyhole, Server, ShieldCheck } from 'lucide-react'
import { StatCard } from '@/components/v2/admin/stat-card'
import { safeEvidenceLink, type Phase2Observation } from '@/lib/audit/phase2/observation'
import type { Phase2Summary } from '@/lib/audit/storage'
import { auditSources, resultLabels, type AuditId } from '@/lib/audit/registry'
import { AuditPanel, AuditStatus } from './audit-ui'

const utc = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' })

export function Phase2ObservationTable({ items, previous = false }: {
  items: Phase2Observation[]
  previous?: boolean
}) {
  if (items.length === 0) return null
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="bg-[var(--surface-2)]">
          <tr>{['Comprobación', 'Evaluación', 'Fuente y ambiente', 'Evidencia'].map((title) => (
            <th scope="col" className="p-3" key={title}>{title}</th>
          ))}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-c)]">
          {items.map((item) => {
            const link = safeEvidenceLink(item.reference)
            return (
              <tr className="align-top" key={`${item.id}-${item.source}`}>
                <th scope="row" className="p-3">{item.title}</th>
                <td className="p-3">
                  <AuditStatus status={item.status} />
                  {(item.priority || item.classification) && (
                    <p className="mt-1 text-xs">{[item.priority, item.classification === 'advertencia'
                      ? 'Advertencia automática' : item.classification === 'confirmado' ? 'Hallazgo confirmado' : undefined].filter(Boolean).join(' · ')}</p>
                  )}
                </td>
                <td className="p-3">
                  <p>{auditSources[item.source]} · {item.observedEnvironment === 'aislado' ? 'Aislado' : 'Producción'}</p>
                  {item.synthetic && <p className="text-xs text-[var(--muted)]">Datos o prueba sintéticos</p>}
                </td>
                <td className="p-3">
                  <details>
                    <summary className="cursor-pointer font-bold">{previous ? 'Ver evidencia anterior' : 'Ver criterio y evidencia'}</summary>
                    <p className="mt-2">{item.criterion}</p>
                    <p className="mt-1 text-[var(--muted)]">{item.evidence}</p>
                    {item.coverage && <p className="mt-1 text-xs">{item.coverage}</p>}
                    <p className="mt-1 text-xs">{item.scope} · <time dateTime={item.observedAt}>{utc.format(new Date(item.observedAt))} UTC</time></p>
                    {item.metrics && <dl className="mt-2 grid gap-1 text-xs">
                      {item.metrics.map(({ label, value }) => <div className="flex gap-2" key={label}><dt>{label}</dt><dd className="font-bold">{value}</dd></div>)}
                    </dl>}
                    {link && <a href={link} target="_blank" rel="noreferrer" className="mt-2 inline-block underline">Abrir fuente autorizada</a>}
                  </details>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function auditIndicators(auditId: AuditId, items: Phase2Observation[]) {
  const measure = (id: string, label: string): number | string =>
    items.find((item) => item.id === id)?.metrics?.find((entry) => entry.label === label)?.value ?? '—'
  const observed = (id: string) => {
    const status = items.find((item) => item.id === id)?.status
    return status ? resultLabels[status] : '—'
  }
  const count = (predicate: (item: Phase2Observation) => boolean) => items.length ? items.filter(predicate).length : '—'
  switch (auditId) {
    case 'access': {
      const profiles = items.find((item) => item.id === 'access-profiles')?.metrics
      return [
        { label: 'Perfiles visibles', value: profiles?.reduce((sum, entry) => sum + (typeof entry.value === 'number' ? entry.value : 0), 0) ?? '—', icon: KeyRound },
        { label: 'Controles Auth evaluados', value: count((item) => item.source === 'auth' && item.status !== 'pendiente'), icon: ShieldCheck },
        { label: 'Permisos fuera del contrato', value: count((item) => item.id.startsWith('grant-')), icon: FileWarning },
      ]
    }
    case 'security': return [
      { label: 'Tablas con RLS', value: measure('rls-enabled', 'Tablas con RLS'), icon: LockKeyhole },
      { label: 'Tablas evaluadas', value: measure('rls-enabled', 'Tablas evaluadas'), icon: Database },
      { label: 'Hallazgos confirmados', value: count((item) => item.classification === 'confirmado' && item.status === 'no-conforme'), icon: FileWarning },
    ]
    case 'database': return [
      { label: 'Tablas inventariadas', value: measure('inventory', 'Tablas observadas'), icon: Database },
      { label: 'Conteos completos', value: measure('inventory', 'Conteos completos'), icon: ClipboardList },
      { label: 'Comprobaciones con incidencias', value: count((item) => item.status === 'no-conforme'), icon: FileWarning },
    ]
    case 'logs': return [
      { label: 'Eventos de audit_logs', value: measure('activity-log', 'Eventos observados'), icon: Activity },
      { label: 'Acciones a revisar', value: measure('activity-log', 'Acciones a revisar'), icon: FileWarning },
      { label: 'Eventos de plataforma', value: measure('platform-logs', 'Eventos de plataforma'), icon: Server },
    ]
    case 'changes': return [
      { label: 'Autores distintos', value: measure('data-changes', 'Autores distintos'), icon: KeyRound },
      { label: 'Despliegues READY', value: measure('deployments', 'Despliegues READY'), icon: Server },
      { label: 'Versión de GitHub', value: observed('code-version'), icon: ClipboardList },
    ]
    case 'integrity': return [
      { label: 'Líneas examinadas', value: measure('crud-read', 'Líneas examinadas'), icon: Database },
      { label: 'Valores inválidos', value: measure('crud-read', 'Valores inválidos'), icon: FileWarning },
      { label: 'Prueba CRUD', value: observed('crud-write'), icon: ClipboardList },
    ]
    case 'compliance': return [
      { label: 'Controles examinados', value: items.length || '—', icon: ShieldCheck },
      { label: 'Con evidencia parcial', value: count((item) => item.status === 'parcial'), icon: ClipboardList },
      { label: 'Pendientes', value: count((item) => item.status === 'pendiente'), icon: History },
    ]
    case 'performance': return [
      { label: 'Portada (ms)', value: measure('page-time', 'Tiempo de respuesta (ms)'), icon: Gauge },
      { label: 'Salud (ms)', value: measure('health-time', 'Tiempo de respuesta (ms)'), icon: Activity },
      { label: 'Fuera de criterio', value: count((item) => item.status === 'no-conforme'), icon: FileWarning },
    ]
    case 'backup': return [
      { label: 'Copias completadas', value: measure('database-backups', 'Copias completadas'), icon: Database },
      { label: 'Código versionado', value: observed('code-version'), icon: ClipboardList },
      { label: 'Verificaciones pendientes', value: count((item) => item.status === 'pendiente'), icon: History },
    ]
    case 'availability': return []
  }
}

export function Phase2Results({ summary, auditId }: { summary: Phase2Summary | null; auditId: AuditId }) {
  const latest = summary?.latest
  const items = latest?.observations ?? []
  const indicators = auditIndicators(auditId, items)
  const metrics = items.flatMap((item) => item.metrics?.filter((metric) => typeof metric.value === 'number')
    .map((metric) => ({ ...metric, id: item.id })) ?? []).slice(0, 8)
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        {indicators.map((indicator) => <StatCard key={indicator.label} {...indicator} />)}
      </div>
      <AuditPanel title="Última ejecución">
        {!latest ? <p className="p-5 text-sm text-[var(--muted)]">{summary ? 'Ejecuta una comprobación para obtener evidencia.' : 'El resumen de auditoría no está disponible.'}</p> : (
          <>
            <p className="px-5 py-4 text-sm text-[var(--muted)]"><time dateTime={latest.created_at}>{utc.format(new Date(latest.created_at))} UTC</time></p>
            {metrics.length > 0 && <dl className="flex flex-wrap gap-4 border-y border-[var(--border-c)] px-5 py-4 text-sm">
              {metrics.map(({ id, label, value }) => <div key={`${id}-${label}`}><dt className="text-[var(--muted)]">{label}</dt><dd className="font-bold">{value}</dd></div>)}
            </dl>}
            <Phase2ObservationTable items={items} />
          </>
        )}
      </AuditPanel>
      {!!summary?.prior.length && <AuditPanel title="Última evidencia válida de fuentes pendientes"><Phase2ObservationTable items={summary.prior} previous /></AuditPanel>}
    </>
  )
}
