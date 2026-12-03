import type { ObservationDraft, Query } from './types'

type Context = {
  query?: Query
  environment: 'aislado' | 'produccion'
  from: string
  signal: AbortSignal
}

const logsSql = `
  with recent as (
    select action, entity_type, user_id, changes
    from public.audit_logs
    where created_at >= $1::timestamptz
    order by created_at desc limit 500
  )
  select count(*)::int as evaluated,
    count(*) filter (where action ~* '(delete|role|admin|fail|denied)')::int as flagged,
    count(*) filter (where user_id is null)::int as unattributed,
    count(*) filter (where changes is not null)::int as with_changes
  from recent
`

const changesSql = `
  with recent as (
    select action, entity_type, user_id, changes
    from public.audit_logs
    where created_at >= $1::timestamptz
    order by created_at desc limit 500
  )
  select count(*) filter (where entity_type in ('product','category','extra','discount','order','profile'))::int as business_changes,
    count(*) filter (where changes is not null)::int as with_before_after,
    count(*) filter (where user_id is null)::int as without_actor,
    count(distinct user_id)::int as actors
  from recent
`

const integritySql = `
  with sampled as (
    select order_id, quantity, price_at_purchase
    from public.order_items order by id desc limit 500
  )
  select count(*)::int as evaluated,
    count(*) filter (where quantity is null or quantity < 1 or quantity > 99
      or price_at_purchase is null or price_at_purchase < 0)::int as invalid,
    count(*) filter (where not exists (
      select 1 from public.orders o where o.id = sampled.order_id
    ))::int as orphaned
  from sampled
`

const complianceSql = `
  select (to_regclass('public.audit_logs') is not null) as audit_table,
    (to_regclass('public.orders') is not null) as orders_table
`

export const extendedStatements = [logsSql, changesSql, integritySql, complianceSql] as const

const githubReference = 'https://github.com/Yamcom5/El-Rico-Piura-FINAL'
const supabaseReference = 'https://supabase.com/dashboard/project/wlsgdsadtgmxcqkomyuv'
const vercelReference = 'https://vercel.com/dashboard'
const pending = (id: string, title: string, source: ObservationDraft['source'], criterion: string,
  evidence: string, reference?: string): ObservationDraft =>
  ({ id, title, source, status: 'pendiente', criterion, evidence, reference, coverage: 'Fuente no acreditada para esta ejecución.' })

function safeCount(value: unknown) {
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN
  return Number.isSafeInteger(number) && number >= 0 ? number : undefined
}

async function rows(query: Query | undefined, sql: string, params: (string | number)[] = []) {
  if (!query) return undefined
  try { return await query(sql, params) } catch { return undefined }
}

async function json(url: string, token: string | undefined, signal: AbortSignal) {
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      cache: 'no-store', redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    })
    if (!response.ok || !response.body) { await response.body?.cancel(); return undefined }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = '', size = 0
    try {
      for (;;) {
        const part = await reader.read()
        if (part.done) break
        size += part.value.byteLength
        if (size > 128_000) { await reader.cancel(); return undefined }
        text += decoder.decode(part.value, { stream: true })
      }
      return JSON.parse(text + decoder.decode()) as unknown
    } finally { reader.releaseLock() }
  } catch { return undefined }
}

async function githubCommit(context: Context): Promise<ObservationDraft> {
  const criterion = 'Existe una versión rastreable del código en el repositorio original.'
  if (context.environment !== 'produccion') return pending('code-version', 'Versión del código', 'github', criterion,
    'El entorno aislado no consulta el repositorio original.', githubReference)
  const data = await json('https://api.github.com/repos/Yamcom5/El-Rico-Piura-FINAL/commits?per_page=1',
    process.env.AUDIT_GITHUB_READ_TOKEN, context.signal)
  const commit = Array.isArray(data) ? data[0] as Record<string, unknown> | undefined : undefined
  const sha = typeof commit?.sha === 'string' && /^[a-f0-9]{40}$/.test(commit.sha) ? commit.sha : undefined
  if (!sha) return pending('code-version', 'Versión del código', 'github', criterion,
    'GitHub no devolvió una revisión autorizada.', githubReference)
  return {
    id: 'code-version', title: 'Versión del código', source: 'github', status: 'conforme', criterion,
    evidence: `Última revisión visible: ${sha.slice(0, 12)}.`,
    coverage: 'Último commit visible en la rama predeterminada; no acredita respaldo de la base de datos.',
    reference: `${githubReference}/commit/${sha}`,
  }
}

async function vercelDeployments(context: Context): Promise<ObservationDraft> {
  const criterion = 'Identificar el despliegue actual y su estado mediante el proyecto autorizado.'
  const project = process.env.AUDIT_VERCEL_PROJECT_ID
  const token = process.env.AUDIT_VERCEL_READ_TOKEN
  if (context.environment !== 'produccion' || !project || !/^prj_[A-Za-z0-9]+$/.test(project) || !token) {
    return pending('deployments', 'Despliegues de Vercel', 'vercel', criterion,
      'Faltan el identificador del proyecto o una credencial de lectura.', vercelReference)
  }
  const data = await json(`https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(project)}&limit=5`, token, context.signal)
  const list = data && typeof data === 'object' && 'deployments' in data
    ? (data as { deployments?: unknown }).deployments : undefined
  if (!Array.isArray(list)) return pending('deployments', 'Despliegues de Vercel', 'vercel', criterion,
    'La API no devolvió despliegues utilizables.', vercelReference)
  const ready = list.filter((item) => item && typeof item === 'object' && (item as { state?: unknown }).state === 'READY').length
  return {
    id: 'deployments', title: 'Despliegues de Vercel', source: 'vercel',
    status: list.length === 0 ? 'pendiente' : ready ? 'conforme' : 'parcial', criterion,
    evidence: `${list.length} despliegues recientes observados; ${ready} en estado READY.`,
    metrics: [{ label: 'Despliegues READY', value: ready }],
    coverage: 'Máximo cinco despliegues. El estado READY no acredita disponibilidad extremo a extremo.',
    reference: vercelReference,
  }
}

async function backups(context: Context): Promise<ObservationDraft> {
  const criterion = 'Existe al menos una copia de base de datos completada en el proyecto original.'
  const token = process.env.AUDIT_SUPABASE_BACKUP_READ_TOKEN ?? process.env.AUDIT_SUPABASE_READ_TOKEN
  if (context.environment !== 'produccion' || !token) return pending('database-backups', 'Copias de base de datos', 'supabase',
    criterion, 'Falta un token con permiso backups_read.', `${supabaseReference}/database/backups`)
  const data = await json('https://api.supabase.com/v1/projects/wlsgdsadtgmxcqkomyuv/database/backups', token, context.signal)
  const list = data && typeof data === 'object' && 'backups' in data
    ? (data as { backups?: unknown }).backups : undefined
  if (!Array.isArray(list)) return pending('database-backups', 'Copias de base de datos', 'supabase',
    criterion, 'Supabase no devolvió un inventario de copias autorizado.', `${supabaseReference}/database/backups`)
  const completed = list.filter((item) => item && typeof item === 'object' &&
    (item as { status?: unknown }).status === 'COMPLETED').length
  return {
    id: 'database-backups', title: 'Copias de base de datos', source: 'supabase',
    status: completed ? 'conforme' : 'no-conforme', criterion,
    evidence: `${completed} copias completadas entre ${list.length} registros de respaldo devueltos.`,
    metrics: [{ label: 'Copias completadas', value: completed }],
    coverage: 'Inventario de la Management API. No verifica restaurabilidad ni archivos de Storage.',
    reference: `${supabaseReference}/database/backups`,
    ...(completed ? {} : { priority: 'Alta' as const, classification: 'confirmado' as const }),
  }
}

async function supabaseLogs(context: Context): Promise<ObservationDraft> {
  const criterion = 'Contar eventos de Auth, PostgreSQL y API Gateway en una ventana de 24 horas UTC.'
  const token = process.env.AUDIT_SUPABASE_LOGS_READ_TOKEN ?? process.env.AUDIT_SUPABASE_READ_TOKEN
  if (context.environment !== 'produccion' || !token) return pending('platform-logs', 'Logs de Supabase', 'supabase',
    criterion, 'Falta un token con permiso analytics_logs_read.', `${supabaseReference}/logs/explorer`)
  const end = new Date()
  const start = new Date(end.getTime() - 24 * 60 * 60 * 1000)
  const url = new URL('https://api.supabase.com/v1/projects/wlsgdsadtgmxcqkomyuv/analytics/endpoints/logs')
  url.searchParams.set('sql', "select source, count() as events from logs where source in ('auth_logs','auth_audit_logs','postgres_logs','edge_logs') group by source limit 10")
  url.searchParams.set('iso_timestamp_start', start.toISOString())
  url.searchParams.set('iso_timestamp_end', end.toISOString())
  const data = await json(url.href, token, context.signal)
  const result = data && typeof data === 'object' && 'result' in data && !('error' in data && (data as { error?: unknown }).error)
    ? (data as { result?: unknown }).result : undefined
  if (!Array.isArray(result)) return pending('platform-logs', 'Logs de Supabase', 'supabase',
    criterion, 'La API de logs no devolvió un agregado utilizable.', `${supabaseReference}/logs/explorer`)
  const counts = result.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const row = entry as { source?: unknown; events?: unknown }
    if (!['auth_logs', 'auth_audit_logs', 'postgres_logs', 'edge_logs'].includes(String(row.source))) return []
    const value = safeCount(row.events)
    return value === undefined ? [] : [{ label: String(row.source), value }]
  })
  const total = counts.reduce((sum, item) => sum + item.value, 0)
  return {
    id: 'platform-logs', title: 'Logs de Supabase', source: 'supabase',
    status: total ? 'parcial' : 'pendiente', criterion,
    evidence: `${total} eventos agregados en la ventana observada; no se descargaron mensajes ni datos personales.`,
    coverage: `${start.toISOString()} a ${end.toISOString()} UTC. Una ventana vacía no acredita ausencia de fallos.`,
    metrics: [{ label: 'Eventos de plataforma', value: total }, ...counts], reference: `${supabaseReference}/logs/explorer`,
  }
}

async function httpTiming(context: Context, path: '/' | '/api/health'): Promise<ObservationDraft> {
  const id = path === '/' ? 'page-time' : 'health-time'
  const title = path === '/' ? 'Tiempo de la portada' : 'Tiempo del endpoint de salud'
  const criterion = 'Respuesta HTTP satisfactoria en un sondeo puntual de 2000 ms o menos; umbral adoptado para esta auditoría.'
  const origin = context.environment === 'produccion'
    ? 'https://el-rico-piura-final-smkc.vercel.app'
    : process.env.AUDIT_APP_ORIGIN
  if (!origin || (context.environment === 'aislado' && !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin))) {
    return pending(id, title, 'http', criterion, 'No hay un origen autorizado para este ambiente.')
  }
  const url = `${origin}${path}`
  try {
    const started = performance.now()
    const response = await fetch(url, { cache: 'no-store', redirect: 'manual',
      signal: AbortSignal.any([context.signal, AbortSignal.timeout(5000)]) })
    const duration = Math.round(performance.now() - started)
    await response.body?.cancel()
    return {
      id, title, source: 'http',
      status: !response.ok ? 'pendiente' : duration <= 2000 ? 'conforme' : 'no-conforme',
      criterion, evidence: `HTTP ${response.status}; ${duration} ms desde este punto de observación.`,
      coverage: 'Una solicitud GET; no es una prueba de carga ni acredita latencia de todos los usuarios.',
      reference: context.environment === 'produccion' ? url : undefined,
      metrics: [{ label: 'Tiempo de respuesta (ms)', value: duration }],
      ...(response.ok && duration > 2000 ? { priority: 'Media' as const, classification: 'confirmado' as const } : {}),
    }
  } catch {
    return pending(id, title, 'http', criterion,
      'Timeout o error de conexión desde este punto; no demuestra indisponibilidad global.',
      context.environment === 'produccion' ? url : undefined)
  }
}

export async function collectExtended(audit: string, context: Context): Promise<ObservationDraft[]> {
  if (audit === 'logs') {
    const [row] = await rows(context.query, logsSql, [context.from]) ?? []
    const evaluated = safeCount(row?.evaluated)
    const flagged = safeCount(row?.flagged)
    return [
      evaluated === undefined ? pending('activity-log', 'Actividad en audit_logs', 'postgres',
        'Registrar eventos de los últimos 30 días UTC.', 'No se pudo consultar audit_logs.')
        : {
          id: 'activity-log', title: 'Actividad en audit_logs', source: 'postgres',
          status: evaluated ? 'parcial' : 'pendiente', criterion: 'Registrar eventos de los últimos 30 días UTC.',
          evidence: `${evaluated} eventos de una muestra máxima de 500; ${flagged ?? 0} con acciones sensibles por nombre.`,
          coverage: `Desde ${context.from} UTC; solo filas visibles. El nombre de una acción no confirma abuso.`,
          metrics: [{ label: 'Eventos observados', value: evaluated }, { label: 'Acciones a revisar', value: flagged ?? 0 }],
        },
      await supabaseLogs(context),
      pending('runtime-logs', 'Logs de Vercel', 'vercel', 'Consultar eventos de ejecución del despliegue autorizado.',
        'La integración de Runtime Logs requiere una fuente con permiso de lectura; no se infieren eventos.',
        vercelReference),
    ]
  }
  if (audit === 'changes') {
    const [row] = await rows(context.query, changesSql, [context.from]) ?? []
    const changes = safeCount(row?.business_changes)
    const withoutActor = safeCount(row?.without_actor)
    return [
      await githubCommit(context), await vercelDeployments(context),
      changes === undefined ? pending('data-changes', 'Cambios de datos registrados', 'postgres',
        'Rastrear cambios de negocio con autor y evidencia de valores.', 'No se pudo consultar audit_logs.')
        : {
          id: 'data-changes', title: 'Cambios de datos registrados', source: 'postgres',
          status: !changes ? 'pendiente' : withoutActor ? 'parcial' : 'parcial',
          criterion: 'Rastrear cambios de negocio con autor y evidencia de valores.',
          evidence: `${changes} eventos de negocio; ${withoutActor ?? 0} sin usuario; ${safeCount(row?.with_before_after) ?? 0} con campo changes no nulo.`,
          coverage: `Muestra de hasta 500 registros desde ${context.from} UTC. La procedencia de audit_logs no está acreditada para eventos históricos.`,
          metrics: [{ label: 'Autores distintos', value: safeCount(row?.actors) ?? 0 }],
        },
    ]
  }
  if (audit === 'integrity') {
    const [row] = await rows(context.query, integritySql) ?? []
    const evaluated = safeCount(row?.evaluated), invalid = safeCount(row?.invalid), orphaned = safeCount(row?.orphaned)
    return [
      evaluated === undefined ? pending('crud-read', 'Integridad de lectura', 'postgres',
        'Examinar una muestra acotada de líneas de pedido.', 'No se pudo consultar la muestra de lectura.')
        : {
          id: 'crud-read', title: 'Integridad de lectura', source: 'postgres',
          status: !evaluated ? 'pendiente' : invalid ? 'no-conforme' : 'parcial',
          criterion: 'Cantidades de 1 a 99, precios no negativos y referencia de pedido existente.',
          evidence: `${evaluated} líneas visibles; ${invalid ?? 0} valores inválidos y ${orphaned ?? 0} referencias sin pedido visible.`,
          coverage: 'Muestra máxima de 500 líneas; RLS puede ocultar pedidos y producir falsos huérfanos. Requiere visibilidad completa para confirmar referencias.',
          metrics: [{ label: 'Líneas examinadas', value: evaluated }, { label: 'Valores inválidos', value: invalid ?? 0 },
            { label: 'Referencias sin pedido visible', value: orphaned ?? 0 }],
          ...((invalid || orphaned) ? { priority: 'Alta' as const, classification: 'advertencia' as const } : {}),
        },
      pending('crud-write', 'Crear, actualizar y eliminar', 'test',
        'Ejecutar CRUD únicamente con datos sintéticos en un entorno aislado.',
        'No se realizan escrituras de prueba contra el sistema original.'),
    ]
  }
  if (audit === 'compliance') {
    const [row] = await rows(context.query, complianceSql) ?? []
    return [
      { id: 'iso-access', title: 'ISO 27001:2022 · A.5.15 Control de acceso', source: 'auth',
        status: 'pendiente', criterion: 'Verificar reglas de acceso aprobadas y evidencia operativa.',
        evidence: 'La existencia de roles o del módulo no acredita por sí sola una política organizacional.',
        reference: 'https://www.iso.org/standard/27001' },
      row ? { id: 'iso-logging', title: 'ISO 27001:2022 · A.8.15 Registro', source: 'postgres',
        status: row.audit_table === true ? 'parcial' : 'no-conforme',
        criterion: 'Existe un mecanismo de registro y se verifica su confiabilidad.',
        evidence: row.audit_table === true ? 'audit_logs existe en el catálogo; la procedencia y protección histórica requieren evaluación.'
          : 'audit_logs no se observó en el catálogo.',
        coverage: 'Presencia de tabla, no evaluación de todos los controles de registro.' }
        : pending('iso-logging', 'ISO 27001:2022 · A.8.15 Registro', 'postgres',
          'Existe un mecanismo de registro y se verifica su confiabilidad.', 'Catálogo sin acceso autorizado.'),
      pending('iso-backup', 'ISO 27001:2022 · A.8.13 Respaldo', 'supabase',
        'Verificar respaldo y restauración contra criterios institucionales.', 'La prueba de restauración queda pendiente.',
        `${supabaseReference}/database/backups`),
      pending('iso-monitoring', 'ISO 27001:2022 · A.8.16 Monitoreo', 'vercel',
        'Verificar monitoreo, alertas y atención de eventos.', 'No se acreditó un proceso continuo de monitoreo.',
        vercelReference),
    ]
  }
  if (audit === 'performance') return [
    await httpTiming(context, '/'), await httpTiming(context, '/api/health'),
    pending('query-latency', 'Consultas PostgreSQL lentas', 'postgres',
      'Observar métricas de consultas sin ejecutar carga.', 'No hay una fuente de métricas de consultas autorizada.'),
  ]
  if (audit === 'backup') return [
    await githubCommit(context), await backups(context),
    pending('file-backups', 'Archivos de Storage', 'supabase',
      'Verificar inventario y copias de objetos de Storage.', 'No se dispone de evidencia autorizada de copias de archivos.',
      `${supabaseReference}/storage/buckets`),
    pending('restore-test', 'Prueba de restauración', 'test',
      'Restauración comprobada en entorno aislado con fecha y alcance.', 'No se realizó una restauración; no se infiere su éxito.'),
  ]
  return []
}
