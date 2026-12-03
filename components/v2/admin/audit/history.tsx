import Link from 'next/link'
import { Button } from '@/components/v2/ui/button'
import { audits, auditSources, resultLabels, type AuditId } from '@/lib/audit/registry'
import { historyPageLink, type AuditFilters } from '@/lib/audit/filters'
import type { getAuditHistory } from '@/lib/audit/storage'
import { AuditPanel, AuditStatus } from './audit-ui'
import { Phase2ObservationTable } from './phase2-results'

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' })
const environmentLabels = { produccion: 'Producción', aislado: 'Aislado' }
const outcomeLabels = {
  passed: 'Respuesta válida', 'http-failed': 'Respuesta HTTP fuera de criterio',
  'invalid-response': 'Contrato inválido', timeout: 'Tiempo de espera agotado', 'connection-error': 'Error de conexión o lectura',
}

type HistoryProps = {
  data: Awaited<ReturnType<typeof getAuditHistory>>
  filters: AuditFilters
  auditId?: AuditId
  activeRun?: string
}

const fieldStyle = 'h-9 min-w-0 rounded-md border border-[var(--border-c)] bg-white px-2 text-sm font-normal'

export function AuditHistory({ data, filters, auditId, activeRun }: HistoryProps) {
  const base = auditId ? `/admin/audit/${auditId}` : '/admin/audit'
  return (
    <AuditPanel title="Historial de ejecuciones" id="historial">
      <form key={JSON.stringify(filters)} action={`${base}#historial`} className="flex flex-wrap items-end gap-3 border-b border-[var(--border-c)] p-5">
        {!auditId && (
          <label className="grid gap-1 text-xs font-bold">Auditoría
            <select name="audit" className={fieldStyle} defaultValue={filters.audit ?? ''}>
              <option value="">Todas</option>
              {audits.map((audit) => <option key={audit.id} value={audit.id}>{audit.title}</option>)}
            </select>
          </label>
        )}
        <label className="grid gap-1 text-xs font-bold">Resultado
          <select name="status" className={fieldStyle} defaultValue={filters.status ?? ''}>
            <option value="">Todos</option>
            {Object.entries(resultLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold">Ambiente observado
          <select name="environment" className={fieldStyle} defaultValue={filters.environment ?? ''}>
            <option value="">Todos</option>
            <option value="produccion">Producción</option>
            <option value="aislado">Aislado</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold">Fuente
          <select name="source" className={fieldStyle} defaultValue={filters.source ?? ''}>
            <option value="">Todas</option>
            {Object.entries(auditSources).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold">Prioridad
          <select name="priority" className={fieldStyle} defaultValue={filters.priority ?? ''}>
            <option value="">Todas</option>
            {['Crítica', 'Alta', 'Media', 'Baja'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold">Desde (UTC)
          <input name="from" type="date" className={fieldStyle} defaultValue={filters.from} />
        </label>
        <label className="grid gap-1 text-xs font-bold">Hasta (UTC)
          <input name="through" type="date" className={fieldStyle} defaultValue={filters.through} />
        </label>
        <Button type="submit" size="sm" variant="outline">Filtrar</Button>
        <Button asChild size="sm" variant="ghost"><Link href={`${base}#historial`} prefetch={false}>Limpiar</Link></Button>
      </form>
      {data.kind !== 'ready' ? (
        <p className="p-5 text-sm text-[var(--muted)]">
          {data.kind === 'not-configured' ? 'Almacenamiento de auditoría sin configurar.' : 'No se pudo consultar el almacén de auditoría.'}
        </p>
      ) : (
        <>
          {data.history.runs.length === 0 && <p className="p-5 text-sm text-[var(--muted)]">No hay ejecuciones registradas para estos filtros.</p>}
          <div className="divide-y divide-[var(--border-c)]">
            {data.history.runs.map((run) => {
              const availability = run.observations.filter((item) => 'signal' in item)
              const visibleAvailability = availability.filter((item) =>
                (!filters.status || item.status === filters.status) &&
                (!filters.source || item.source === filters.source) &&
                !filters.priority)
              const controls = run.observations.filter((item) => 'id' in item)
              const visibleControls = controls.filter((item) =>
                (!filters.status || item.status === filters.status) &&
                (!filters.priority || item.priority === filters.priority) &&
                (!filters.source || item.source === filters.source))
              return (
              <details className="scroll-mt-6 p-5" key={run.id} id={`ejecucion-${run.id}`} open={activeRun === run.id || undefined}>
                <summary className="cursor-pointer text-sm font-bold">
                  <time dateTime={run.created_at}>{dateFormat.format(new Date(run.created_at))} UTC</time>
                  {' · '}{environmentLabels[run.observed_environment]} · {audits.find((audit) => audit.id === run.audit_id)?.title}
                  <span className="ml-3 font-normal text-[var(--muted)]">
                    {run.observations.filter((observation) => observation.status === 'conforme').length}/{run.observations.length} resultados conformes
                  </span>
                </summary>
                <p className="mt-3 break-words text-xs text-[var(--muted)]">
                  Ejecución {run.id} · {run.execution_environment === 'local' ? 'Local' : 'Demo'}{run.version && ` · ${run.version}`}
                </p>
                {controls.length > 0 ? <Phase2ObservationTable items={visibleControls} /> : <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-[var(--surface-2)]">
                      <tr>{['Servicio y destino', 'Resultado', 'Respuesta', 'Criterio y evidencia'].map((title) => (
                        <th scope="col" className="p-3" key={title}>{title}</th>
                      ))}</tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-c)]">
                      {visibleAvailability.map((item) => (
                        <tr className="align-top" key={item.signal}>
                          <th scope="row" className="p-3">
                            {item.service}
                            <span className="block max-w-xs break-all text-xs font-normal text-[var(--muted)]">{item.url}</span>
                          </th>
                          <td className="p-3"><AuditStatus status={item.status} /><p className="mt-1 text-xs">{outcomeLabels[item.outcome]}</p></td>
                          <td className="p-3">{item.httpStatus === null ? 'Sin código HTTP' : `HTTP ${item.httpStatus}`}<br />{item.durationMs} ms</td>
                          <td className="p-3">
                            {item.criterion}
                            <p className="mt-1 text-xs text-[var(--muted)]">{item.evidence}</p>
                            <time className="text-xs text-[var(--muted)]" dateTime={item.observedAt}>
                              {dateFormat.format(new Date(item.observedAt))} UTC · {item.scope}
                            </time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>}
              </details>
              )
            })}
          </div>
          {(filters.page > 1 || filters.page * 10 < data.history.filteredTotal) && (
            <nav aria-label="Páginas del historial" className="flex items-center gap-3 border-t border-[var(--border-c)] p-5 text-sm">
              {filters.page > 1 && <Link prefetch={false} href={historyPageLink(base, filters, filters.page - 1)}>Anterior</Link>}
              <span>Página {filters.page}</span>
              {filters.page < 1000 && filters.page * 10 < data.history.filteredTotal &&
                <Link prefetch={false} href={historyPageLink(base, filters, filters.page + 1)}>Siguiente</Link>}
            </nav>
          )}
        </>
      )}
    </AuditPanel>
  )
}
