import type { AuditId } from './registry'

export const baseline = {
  date: '2026-12-03',
  repositorySha: 'c20af8e34964532ab563320fcd08842a4745433c',
  deploymentSha: 'db29096aa04a32b9de21cd1ff383b79eaaa539a3',
} as const

type Finding = {
  id: string
  audits: readonly AuditId[]
  priority: 'Crítica' | 'Alta' | 'Media'
  title: string
  summary: string
  evidence: readonly string[]
  source: string
  environment: string
}

export const findings: readonly Finding[] = [
  {
    id: 'F0-01', audits: ['access', 'security'], priority: 'Crítica',
    title: 'Atributos de autorización modificables',
    summary: 'El catálogo mostraba permisos de edición de role e is_active sobre el perfil propio. El rol se usaba para autorizar la administración.',
    evidence: ['pg_policies.profiles_update y profiles_insert', 'information_schema.column_privileges · profiles.role e is_active', 'pg_proc · is_admin()', 'lib/admin-auth.ts:15–22', 'app/admin/layout.tsx:17–18'],
    source: 'Código y catálogo de PostgreSQL', environment: 'Repositorio y Supabase de producción',
  },
  {
    id: 'F0-02', audits: ['security', 'database', 'integrity'], priority: 'Alta',
    title: 'Escrituras fuera del checkout validado',
    summary: 'Las políticas de inserción verificaban la propiedad, con grants que cubrían cantidades, precios y totales fuera de la RPC de checkout.',
    evidence: ['pg_policies · orders_insert, order_items_insert y payments_insert', 'information_schema.column_privileges', 'supabase/migrations/202606200003_add_culqi_payment_fields.sql:84–269'],
    source: 'Catálogo de PostgreSQL y migración', environment: 'Repositorio y Supabase de producción',
  },
  {
    id: 'F0-03', audits: ['logs', 'changes', 'security'], priority: 'Alta',
    title: 'Procedencia insuficiente de la bitácora',
    summary: 'Se permitían inserciones de clientes autenticados con actor propio y contenido declarativo. La bitácora por sí sola no acredita autoría.',
    evidence: ['pg_policies · audit_logs_insert y audit_logs_select', 'information_schema.column_privileges · audit_logs', 'lib/order-events.ts:25–39'],
    source: 'Código y catálogo de PostgreSQL', environment: 'Repositorio y Supabase de producción',
  },
  {
    id: 'F0-04', audits: ['integrity'], priority: 'Alta',
    title: 'Discrepancia entre cargo Culqi y persistencia',
    summary: 'El handler intentaba guardar el pago con la sesión del comprador y la política de actualización exigía administrador. La operación de Culqi sigue sin acreditación operativa.',
    evidence: ['app/api/payments/culqi/charge/route.ts:12,52–98', 'app/api/webhooks/culqi/route.ts:39–55', 'pg_policies.payments_update'],
    source: 'Código y catálogo de PostgreSQL', environment: 'Repositorio y Supabase de producción',
  },
  {
    id: 'F0-05', audits: ['integrity', 'database'], priority: 'Alta',
    title: 'Operaciones de negocio no atómicas',
    summary: 'La reasignación de extras, la dirección predeterminada y la actualización de estado con registro de evento usaban escrituras separadas.',
    evidence: ['app/api/admin/extra-assignments/route.ts:42–80', 'lib/v2/addresses.ts:97–107', 'app/api/admin/orders/[id]/route.ts:37–61'],
    source: 'Código fuente', environment: 'Repositorio',
  },
  {
    id: 'F0-06', audits: ['database', 'integrity'], priority: 'Media',
    title: 'Borrado en cascada desde direcciones',
    summary: 'La clave foránea desde pedidos a direcciones aplicaba borrado en cascada, con dependencias adicionales desde líneas y pagos.',
    evidence: ['pg_constraint · orders.address_id, order_items.order_id, payments.order_id', 'pg_policies.addresses_delete'],
    source: 'Catálogo de PostgreSQL', environment: 'Supabase de producción',
  },
  {
    id: 'F0-07', audits: ['availability', 'changes'], priority: 'Media',
    title: 'Diferencia entre versión desplegada y healthcheck local',
    summary: 'En el sondeo de Fase 0 la portada devolvió HTTP 200 y /api/health devolvió HTTP 404. El alias servía un commit anterior al que incorporó la ruta.',
    evidence: ['Vercel · SHA del alias público', 'Git · incorporación de app/api/health/route.ts en c20af8e', 'Sondeo HTTP público · 2026-12-03'],
    source: 'Vercel, Git y HTTP', environment: 'Repositorio y despliegue de producción',
  },
  {
    id: 'F0-08', audits: ['database', 'changes', 'backup'], priority: 'Media',
    title: 'Esquema versionado incompleto',
    summary: 'La comparación histórica identificó seis archivos SQL locales y trece entradas remotas. El conjunto local carecía de la migración base.',
    evidence: ['supabase/migrations/', 'Historial remoto · 20260519053235_create_el_rico_piura_schema y 20260522083819_admin_customers_with_auth_email', 'pg_proc y pg_policies'],
    source: 'Git, catálogo y migraciones de Supabase', environment: 'Repositorio y Supabase de producción',
  },
]
