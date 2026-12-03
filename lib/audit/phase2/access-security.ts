import type { ObservationDraft, Query } from './types'
import { authenticationControls, loadAuthPolicy, loadIsolatedAccessTests, loadSecurityAdvisor, observeHeaders } from './management'

type Options = {
  visibility: 'complete' | 'visible'
  environment: 'aislado' | 'produccion'
  signal: AbortSignal
}

const profilesStatement = `
  SELECT CASE WHEN role IS NULL THEN 'Sin rol'
              WHEN role IN ('cliente', 'administrador') THEN role
              ELSE 'Otros roles' END AS profile_role,
         CASE WHEN is_active IS NULL THEN 'Sin estado explícito'
              WHEN is_active THEN 'Activo' ELSE 'Inactivo' END AS account_state,
         count(*)::int AS profile_count
  FROM public.profiles
  GROUP BY 1, 2
`

const grantsStatement = `
  WITH checks(object_name, column_name, grant_name, principal, expected) AS (VALUES
    ('profiles', 'role', 'UPDATE', 'authenticated', false),
    ('profiles', 'is_active', 'UPDATE', 'authenticated', false),
    ('profiles', 'role', 'INSERT', 'authenticated', false),
    ('profiles', 'first_name', 'UPDATE', 'authenticated', true),
    ('orders', '', 'SELECT', 'anon', false),
    ('orders', '', 'SELECT', 'authenticated', true),
    ('orders', '', 'INSERT', 'authenticated', false),
    ('order_items', '', 'INSERT', 'authenticated', false),
    ('payments', '', 'INSERT', 'authenticated', false),
    ('audit_logs', '', 'INSERT', 'authenticated', false)
  )
  SELECT k.object_name, k.column_name, k.grant_name, k.principal, k.expected,
    CASE WHEN c.oid IS NULL THEN NULL
         WHEN k.column_name = '' THEN
           has_table_privilege(k.principal, c.oid, k.grant_name)
           OR has_any_column_privilege(k.principal, c.oid, k.grant_name)
         WHEN a.attnum IS NOT NULL THEN has_column_privilege(k.principal, c.oid, a.attnum, k.grant_name)
         ELSE NULL END AS effective,
    c.relrowsecurity AS rls,
    CASE WHEN c.oid IS NOT NULL THEN has_table_privilege(k.principal, c.oid, k.grant_name) END AS table_grant,
    EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgrelid = c.oid AND NOT t.tgisinternal AND t.tgenabled <> 'D') AS has_triggers,
    EXISTS (
      SELECT 1 FROM pg_policies p
      WHERE p.schemaname = 'public' AND p.tablename = k.object_name AND p.cmd IN (k.grant_name, 'ALL')
        AND p.permissive = 'RESTRICTIVE' AND (k.principal::name = ANY(p.roles) OR 'public'::name = ANY(p.roles))
    ) AS has_restrictive_policy,
    EXISTS (
      SELECT 1 FROM pg_policies p
      CROSS JOIN LATERAL (SELECT
        regexp_replace(lower(COALESCE(p.qual, '')), '[[:space:]()]', '', 'g') AS use_predicate,
        regexp_replace(lower(COALESCE(p.with_check, p.qual, '')), '[[:space:]()]', '', 'g') AS check_predicate
      ) normalized
      WHERE k.object_name = 'profiles' AND p.schemaname = 'public' AND p.tablename = 'profiles'
        AND p.cmd IN (k.grant_name, 'ALL') AND p.permissive = 'PERMISSIVE'
        AND (k.principal::name = ANY(p.roles) OR 'public'::name = ANY(p.roles))
        AND (k.grant_name <> 'UPDATE' OR normalized.use_predicate IN (
          'auth.uid=id', 'id=auth.uid', 'auth.uid=idoris_admin', 'id=auth.uidoris_admin',
          'auth.uid=idorpublic.is_admin', 'id=auth.uidorpublic.is_admin'
        ))
        AND normalized.check_predicate IN (
          'auth.uid=id', 'id=auth.uid', 'auth.uid=idoris_admin', 'id=auth.uidoris_admin',
          'auth.uid=idorpublic.is_admin', 'id=auth.uidorpublic.is_admin'
        )
    ) AS exact_self_policy,
    COALESCE((
      SELECT array_agg(p.policyname::text ORDER BY p.policyname)
      FROM pg_policies p
      WHERE p.schemaname = 'public' AND p.tablename = k.object_name
        AND p.cmd IN (k.grant_name, 'ALL')
        AND (k.principal::name = ANY(p.roles) OR 'public'::name = ANY(p.roles))
    ), ARRAY[]::text[]) AS policies
  FROM checks k
  LEFT JOIN pg_namespace n ON n.nspname = 'public'
  LEFT JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = k.object_name
  LEFT JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = k.column_name AND a.attnum > 0 AND NOT a.attisdropped
  ORDER BY k.object_name, k.column_name, k.grant_name, k.principal
`

const rlsStatement = `
  SELECT c.relname AS table_name, c.relrowsecurity AS rls,
         count(p.oid)::int AS policy_count,
         (has_table_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE, DELETE')
          OR has_any_column_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE')
          OR has_table_privilege('authenticated', c.oid, 'SELECT, INSERT, UPDATE, DELETE')
          OR has_any_column_privilege('authenticated', c.oid, 'SELECT, INSERT, UPDATE')) AS client_grant
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  LEFT JOIN pg_policy p ON p.polrelid = c.oid
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  GROUP BY c.oid, c.relname, c.relrowsecurity ORDER BY c.relname LIMIT 101
`

const functionsStatement = `
  SELECT p.proname AS function_name, oidvectortypes(p.proargtypes) AS argument_types,
         p.pronargs::int AS argument_count, p.prosecdef AS elevated,
         pg_get_userbyid(p.proowner) AS owner_name,
         EXISTS (SELECT 1 FROM unnest(p.proconfig) c(setting) WHERE c.setting LIKE 'search_path=%') AS search_path_set,
         has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
         has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
         EXISTS (
           SELECT 1 FROM aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner)))
           WHERE grantee = 0 AND privilege_type = 'EXECUTE'
         ) AS public_execute,
         position('is_admin(' in p.prosrc) > 0 AS references_admin_guard
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public' AND p.proname IN ('create_checkout_order', 'get_admin_customers', 'handle_new_user', 'is_admin')
  ORDER BY p.proname, p.pronargs LIMIT 21
`

export const controlStatements = [profilesStatement, grantsStatement, rlsStatement, functionsStatement] as const

const missingPostgres = 'No se obtuvo evidencia del catálogo con el alcance autorizado.'
const matrixCriterion = 'Los roles de cliente usan solo las operaciones previstas. La autorización por fila se evalúa por separado del grant.'
const priorityByLevel = { ERROR: 'Alta', WARN: 'Media', INFO: 'Baja' } as const
const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
const identifier = (value: unknown) => typeof value === 'string' && /^[\p{L}\p{N}_ ,()\[\].-]+$/u.test(value) ? value.slice(0, 100) : 'Objeto no identificado'
const policyList = (value: unknown) => Array.isArray(value) ? value.map(identifier) : []

async function read(query: Query | undefined, statement: string) {
  if (!query) return undefined
  try {
    return await query(statement)
  } catch {
    return undefined
  }
}

async function collectMatrix(query: Query | undefined): Promise<ObservationDraft[]> {
  const rows = await read(query, grantsStatement)
  if (!rows?.length) return [{
    id: 'access-grants', title: 'Matriz de permisos efectivos', source: 'postgres', status: 'pendiente',
    criterion: matrixCriterion, evidence: missingPostgres,
  }]
  const scope = 'ACL efectivo y políticas aplicables a roles web. La semántica de cada predicado requiere evidencia separada.'
  const grants = rows.map((row) => {
    const object = identifier(row.object_name)
    const column = row.column_name ? `.${identifier(row.column_name)}` : ''
    const grant = identifier(row.grant_name)
    const principal = identifier(row.principal)
    const policies = policyList(row.policies)
    return { row, object, column, grant, principal, policies }
  })
  const differences = grants.filter(({ row }) => typeof row.effective === 'boolean' && row.effective !== row.expected)
  const unresolved = grants.filter(({ row }) => typeof row.effective !== 'boolean')

  const summary: ObservationDraft = {
    id: 'access-grants', title: 'Matriz de permisos esperados y efectivos', source: 'postgres',
    status: differences.length ? 'parcial' : unresolved.length ? 'pendiente' : 'conforme',
    criterion: matrixCriterion,
    evidence: `${grants.length - unresolved.length}/${grants.length} grants observados; ${differences.length} difieren del contrato.`,
    coverage: scope,
    metrics: grants.map(({ row, object, column, grant, principal, policies }) => ({
      label: `${principal} · ${grant} · ${object}${column}`,
      value: `Esperado: ${row.expected ? 'sí' : 'no'} · Efectivo: ${typeof row.effective === 'boolean' ? row.effective ? 'sí' : 'no' : 'pendiente'} · RLS: ${typeof row.rls === 'boolean' ? row.rls ? 'sí' : 'no' : 'pendiente'} · Políticas: ${policies.join(', ').slice(0, 350) || 'ninguna'}`,
    })),
  }

  const excesses: ObservationDraft[] = differences.filter(({ row }) => row.effective).map(({ row, object, column, grant, principal, policies }) => {
    const expectedPolicy = object === 'profiles' ? ['profiles_insert', 'profiles_update']
      : [`${object}_insert`]
    const boundedToOrdinaryRows = policies.some((name) => expectedPolicy.includes(name))
    const direct = row.rls === false && row.has_triggers === false && (column !== '' || row.table_grant === true)
    const selfPolicy = row.exact_self_policy === true && row.has_triggers === false && row.has_restrictive_policy === false
    const documentedPolicy = boundedToOrdinaryRows && row.has_triggers === false
    const critical = object === 'profiles' && (column === '.role' || column === '.is_active')
    return {
      id: `grant-${object}-${column.slice(1) || 'table'}-${grant.toLowerCase()}-${principal}`,
      title: `Permiso fuera del contrato · ${object}${column}`, source: 'postgres',
      status: direct || selfPolicy ? 'no-conforme' : documentedPolicy ? 'parcial' : 'pendiente',
      criterion: `${principal} no dispone de ${grant} directo sobre este objeto.`,
      evidence: `El catálogo confirma el grant. ${direct ? 'RLS está deshabilitado.' : selfPolicy ? 'El predicado observado permite actuar sobre el perfil propio y no se detectaron políticas restrictivas ni triggers protectores.' : 'El grant y los nombres de políticas no acreditan por sí solos el alcance de sus predicados.'}`,
      coverage: scope,
      classification: direct || selfPolicy ? 'confirmado' : 'advertencia',
      priority: critical ? 'Crítica' : 'Alta',
    }
  })
  return [summary, ...excesses]
}

export async function collectAccess(query: Query | undefined, options: Options): Promise<ObservationDraft[]> {
  const [groups, matrix, policy, tests] = await Promise.all([
    read(query, profilesStatement),
    collectMatrix(query),
    loadAuthPolicy(options, process.env.AUDIT_AUTH_POLICY_URL, process.env.AUDIT_AUTH_POLICY_READ_TOKEN),
    loadIsolatedAccessTests(options, process.env.AUDIT_ISOLATED_ACCESS_EVIDENCE_URL, process.env.AUDIT_ISOLATED_ACCESS_EVIDENCE_TOKEN),
  ])
  const known = groups?.reduce((sum, row) => sum + count(row.profile_count), 0)
  const outsideRoles = groups?.filter((row) => row.profile_role === 'Otros roles' || row.profile_role === 'Sin rol')
    .reduce((sum, row) => sum + count(row.profile_count), 0) ?? 0
  const profileObservation: ObservationDraft = {
    id: 'access-profiles', title: 'Perfiles por rol y estado', source: 'postgres',
    status: outsideRoles > 0 ? 'no-conforme' : !known || options.visibility !== 'complete' ? 'pendiente' : 'conforme',
    criterion: 'Los perfiles evaluados corresponden a cliente o administrador. Los estados nulos se identifican por separado.',
    evidence: known === undefined ? 'No se pudieron contar perfiles.' : !known ? 'No hay perfiles visibles para evaluar.' : `${known} perfiles visibles; ${outsideRoles} fuera del catálogo de roles.`,
    coverage: options.visibility === 'complete' ? 'Cobertura completa declarada para el observador.' : 'Filas visibles para el observador; no acredita un total global.',
    metrics: groups?.map((row) => ({
      label: `${identifier(row.profile_role)} · ${identifier(row.account_state)}`, value: count(row.profile_count),
    })),
  }
  return [
    profileObservation,
    ...authenticationControls(policy),
    ...matrix,
    tests,
  ]
}

async function collectRls(query: Query | undefined): Promise<ObservationDraft[]> {
  const rows = await read(query, rlsStatement)
  const rlsCriterion = 'Toda tabla de negocio con grants sobre datos para roles de cliente tiene RLS habilitado en PostgreSQL.'
  const emptyCriterion = 'La falta de políticas se justifica cuando una tabla interna deniega el acceso ordinario.'
  if (!rows?.length) return [
    { id: 'rls-enabled', title: 'Cobertura RLS', source: 'postgres', status: 'pendiente', criterion: rlsCriterion, evidence: missingPostgres },
    { id: 'rls-empty', title: 'RLS sin políticas', source: 'postgres', status: 'pendiente', criterion: emptyCriterion, evidence: missingPostgres },
  ]
  const withoutRls = rows.filter((row) => row.rls === false)
  const clientAccessible = withoutRls.filter((row) => row.client_grant === true)
  const withoutPolicies = rows.filter((row) => row.rls === true && count(row.policy_count) === 0)
  const undocumented = withoutPolicies.filter((row) => !['order_email_events', 'password_reset_codes'].includes(String(row.table_name)))
  return [
    {
      id: 'rls-enabled', title: 'Cobertura RLS', source: 'postgres',
      status: clientAccessible.length ? 'no-conforme' : withoutRls.length || rows.length > 100 ? 'pendiente' : 'conforme',
      criterion: rlsCriterion,
      evidence: `${rows.length - withoutRls.length}/${rows.length} tablas inventariadas con RLS; ${clientAccessible.length} sin RLS tienen grants efectivos de cliente en PostgreSQL.`,
      coverage: 'Tablas del esquema public (hasta 101). Los grants del motor no acreditan exposición por Data API.',
      metrics: [{ label: 'Tablas con RLS', value: rows.length - withoutRls.length },
        { label: 'Tablas evaluadas', value: rows.length },
        ...withoutRls.slice(0, 28).map((row) => ({ label: identifier(row.table_name), value: row.client_grant ? 'Grant de cliente presente' : 'Exposición sin acreditar' }))],
      ...(clientAccessible.length ? { priority: 'Alta', classification: 'confirmado' } : {}),
    },
    {
      id: 'rls-empty', title: 'RLS sin políticas', source: 'postgres',
      status: undocumented.length || rows.length > 100 ? 'pendiente' : 'conforme', criterion: emptyCriterion,
      evidence: `${withoutPolicies.length} tablas con RLS y sin políticas; ${undocumented.length} requieren confirmar su finalidad.`,
      coverage: 'Para order_email_events y password_reset_codes, el endurecimiento versionado 202606190002 acredita el cierre del acceso ordinario.',
      metrics: withoutPolicies.slice(0, 30).map((row) => ({ label: identifier(row.table_name), value: undocumented.includes(row) ? 'Finalidad pendiente de verificar' : 'Acceso ordinario cerrado; finalidad documentada' })),
    },
  ]
}

async function collectFunctions(query: Query | undefined): Promise<ObservationDraft> {
  const rows = await read(query, functionsStatement)
  const criterion = 'EXECUTE se concede solo a consumidores previstos y el search_path está fijado. La autorización interna se evalúa por separado.'
  if (!rows?.length) return {
    id: 'security-definer', title: 'Funciones SECURITY DEFINER', source: 'postgres', status: 'pendiente', criterion, evidence: missingPostgres,
  }
  const definer = rows.filter((row) => row.elevated === true)
  const excess = definer.filter((row) =>
    row.public_execute === true || row.anon_execute === true ||
    (row.authenticated_execute === true && (row.function_name === 'handle_new_user' ||
      (row.function_name === 'create_checkout_order' && row.argument_count !== 6))))
  const incomplete = rows.length > 20 || new Set(rows.map((row) => row.function_name)).size < 4 ||
    definer.some((row) => !row.search_path_set || (row.function_name === 'get_admin_customers' && !row.references_admin_guard))
  return {
    id: 'security-definer', title: 'Funciones SECURITY DEFINER', source: 'postgres',
    status: excess.length ? 'no-conforme' : incomplete ? 'pendiente' : 'parcial',
    criterion, evidence: `${definer.length} firmas SECURITY DEFINER observadas; ${excess.length} exceden los consumidores esperados por la fase.`,
    coverage: 'Firmas de checkout, clientes administrativos, alta de perfiles e is_admin. Inspección de catálogo; ninguna función fue invocada.',
    ...(excess.length ? { priority: 'Alta', classification: 'confirmado' } : {}),
    metrics: rows.map((row) => ({
      label: `${identifier(row.function_name)}(${row.argument_types ? identifier(row.argument_types) : ''})`.slice(0, 150),
      value: `Propietario: ${identifier(row.owner_name)} · DEFINER: ${row.elevated ? 'sí' : 'no'} · PUBLIC: ${row.public_execute ? 'sí' : 'no'} · anon: ${row.anon_execute ? 'sí' : 'no'} · authenticated: ${row.authenticated_execute ? 'sí' : 'no'} · search_path fijado: ${row.search_path_set ? 'sí' : 'no'}`,
    })),
  }
}

async function collectAdvisor(options: Options): Promise<ObservationDraft[]> {
  const project = process.env.AUDIT_SUPABASE_PROJECT_REF
  const reference = project && /^[a-z0-9]{20}$/.test(project)
    ? `https://supabase.com/dashboard/project/${project}/advisors/security`
    : 'https://supabase.com/docs/reference/api/v1-get-security-advisors'
  const advisor = await loadSecurityAdvisor(options, project,
    process.env.AUDIT_SUPABASE_ADVISOR_READ_TOKEN ?? process.env.AUDIT_SUPABASE_READ_TOKEN)
  const summary: ObservationDraft = {
    id: 'security-advisor', title: 'Supabase Security Advisor', source: 'advisor',
    status: advisor == null ? 'pendiente' : advisor.length ? 'parcial' : 'conforme',
    criterion: 'Identificar y revisar individualmente los avisos devueltos por el proyecto autorizado.',
    evidence: advisor == null ? 'No se obtuvo una respuesta de Advisor para este ambiente.'
      : `${advisor.length} reglas notificadas; los hallazgos se corroboran con el catálogo cuando existe evidencia.`,
    coverage: 'Avisos automáticos, no constituyen demostración de una vulnerabilidad.', reference,
    ...(advisor?.length ? { classification: 'advertencia' } : {}),
    metrics: advisor?.slice(0, 35).map((rule) => ({ label: rule.name, value: `${priorityByLevel[rule.level]} · ${rule.count ?? 1} aviso(s)` })),
  }
  return [summary]
}

export async function collectSecurity(query: Query | undefined, options: Options): Promise<ObservationDraft[]> {
  const origin = options.environment === 'aislado'
    ? process.env.AUDIT_SECURITY_HTTP_ORIGIN ?? process.env.AUDIT_LOCAL_TARGET
    : process.env.AUDIT_SECURITY_HTTP_ORIGIN
  const [rls, functions, matrix, advisor, headers] = await Promise.all([
    collectRls(query),
    collectFunctions(query),
    collectMatrix(query),
    collectAdvisor(options),
    observeHeaders(options, origin),
  ])
  const importantPermissions = matrix.filter((item) => item.id === 'access-grants' ||
    item.id.includes('profiles') || item.id.includes('audit_logs') || item.id.includes('-orders-'))
  return [...advisor, ...rls, functions, ...importantPermissions, ...headers]
}
