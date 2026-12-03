import type { ObservationDraft, Query } from './types'

type Scope = { full: boolean; from: string; through: string }
type Visibility = 'complete' | 'visible'
type Fields = readonly [table: string, ...columns: string[]]
type Constraint = {
  kind: string
  columns: string[]
  valid: boolean
  targetTable: string | null
  targetColumns: string[]
}
type Table = {
  table_name: string
  rls_active: boolean
  table_select: boolean
  columns: { name: string; readable: boolean; required: boolean; type: string }[]
  constraints: Constraint[]
}

const catalogSQL = `
  with applicable_select_policies as (
    select p.polrelid, p.polpermissive,
           p.polqual is null or pg_catalog.pg_get_expr(p.polqual, p.polrelid) = 'true' as unrestricted
      from pg_catalog.pg_policy p
     where p.polcmd in ('*', 'r') and exists (
       select 1 from unnest(p.polroles) policy_role(oid)
       where case when policy_role.oid = 0 then true else pg_catalog.pg_has_role(policy_role.oid, 'USAGE') end
     )
  )
  select c.relname as table_name,
         pg_catalog.row_security_active(c.oid) and not (
           exists (select 1 from applicable_select_policies p
             where p.polrelid = c.oid and p.polpermissive and p.unrestricted)
           and not exists (select 1 from applicable_select_policies p
             where p.polrelid = c.oid and not p.polpermissive and not p.unrestricted)
         ) as rls_active,
         pg_catalog.has_table_privilege(c.oid, 'SELECT') as table_select,
         coalesce((select jsonb_agg(jsonb_build_object(
           'name', a.attname, 'readable', pg_catalog.has_column_privilege(c.oid, a.attnum, 'SELECT'),
           'required', a.attnotnull, 'type', pg_catalog.format_type(a.atttypid, a.atttypmod)) order by a.attnum)
           from pg_catalog.pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped), '[]') as columns,
         coalesce((select jsonb_agg(constraint_info.value) from (
           select jsonb_build_object(
           'kind', k.contype, 'valid', k.convalidated,
           'columns', array(select a.attname from unnest(k.conkey) with ordinality x(attnum, ord)
             join pg_catalog.pg_attribute a on a.attrelid = c.oid and a.attnum = x.attnum order by x.ord),
           'targetTable', case when target_ns.nspname = 'public' then target.relname end,
           'targetColumns', array(select a.attname from unnest(k.confkey) with ordinality x(attnum, ord)
             join pg_catalog.pg_attribute a on a.attrelid = target.oid and a.attnum = x.attnum order by x.ord)) as value
             from pg_catalog.pg_constraint k left join pg_catalog.pg_class target on target.oid = k.confrelid
             left join pg_catalog.pg_namespace target_ns on target_ns.oid = target.relnamespace
             where k.conrelid = c.oid and k.contype in ('c', 'f')
           union all
           select jsonb_build_object(
             'kind', 'u', 'valid', i.indisvalid and i.indisready,
             'columns', array(select a.attname from unnest(i.indkey) with ordinality x(attnum, ord)
               join pg_catalog.pg_attribute a on a.attrelid = c.oid and a.attnum = x.attnum
               where x.ord <= i.indnkeyatts order by x.ord),
             'targetTable', null, 'targetColumns', '[]'::jsonb)
             from pg_catalog.pg_index i where i.indrelid = c.oid and i.indisunique
               and i.indpred is null and i.indexprs is null
         ) constraint_info), '[]') as constraints
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
   order by c.relname limit 100`

const trackedObjectSQL = `
  select label, present from (values
    ('create_checkout_order(uuid,text,text,text,jsonb)', to_regprocedure('public.create_checkout_order(uuid,text,text,text,jsonb)') is not null),
    ('create_checkout_order(uuid,text,text,text,jsonb,uuid)', to_regprocedure('public.create_checkout_order(uuid,text,text,text,jsonb,uuid)') is not null),
    ('handle_new_user()', to_regprocedure('public.handle_new_user()') is not null),
    ('order_email_events_order_event_key', to_regclass('public.order_email_events_order_event_key') is not null),
    ('order_email_events_order_id_idx', to_regclass('public.order_email_events_order_id_idx') is not null),
    ('order_email_events_user_id_idx', to_regclass('public.order_email_events_user_id_idx') is not null)
  ) tracked(label, present)`

const inventoryTables = [
  'addresses', 'audit_logs', 'categories', 'category_extras', 'discounts', 'extras', 'notifications',
  'order_email_events', 'order_item_extras', 'order_items', 'orders', 'password_reset_codes', 'payments',
  'pickup_locations', 'product_extras', 'products', 'profiles',
] as const

const inventoryCounts = new Map<string, string>(inventoryTables.map((table) => [
  table, `select count(*) as evaluated from public.${table}`,
]))

type Rule = {
  label: string
  requires: readonly Fields[]
  sql: string
  windowed?: boolean
  completeOnly?: boolean
}
type Check = Pick<ObservationDraft, 'id' | 'title' | 'criterion' | 'priority'> & { rules: Rule[] }

// Positional parameters are only dates and an explicit full-scope switch.
const orderPeriod = `($1::integer = 1 or (o.created_at >= $2::timestamptz and o.created_at < $3::timestamptz))`

function counter(
  label: string,
  requires: readonly Fields[],
  from: string,
  condition: string,
  options?: { where?: string; completeOnly?: boolean; windowed?: boolean },
): Rule {
  return {
    label,
    requires,
    sql: `select count(*) as evaluated, count(*) filter (where ${condition}) as invalid from ${from}${options?.where ? ` where ${options.where}` : ''}`,
    completeOnly: options?.completeOnly,
    windowed: options?.windowed,
  }
}

function simple(table: string, columns: string[], condition: string) {
  return counter(table, [[table, ...columns]], `public.${table}`, condition)
}

function perOrder(
  table: string,
  columns: string[],
  condition: string,
  { orders = false, join }: { orders?: boolean; join?: string } = {},
) {
  const from = orders ? 'public.orders o' : `public.${table} r join public.orders o on o.id = r.order_id`
  return counter(table, orders ? [['orders', 'created_at', ...columns]] : [[table, 'order_id', ...columns], ['orders', 'id', 'created_at']],
    join ?? from, condition, { where: orderPeriod, windowed: true })
}

const duplicateKeys = [
  ['categories', 'name'], ['product_extras', 'product_id', 'extra_id'], ['category_extras', 'category_id', 'extra_id'],
] as const

const foreignKeys = [
  ['products', 'category_id', 'categories'], ['addresses', 'user_id', 'profiles'],
  ['orders', 'user_id', 'profiles'], ['orders', 'address_id', 'addresses'], ['orders', 'pickup_location_id', 'pickup_locations'],
  ['order_items', 'order_id', 'orders'], ['order_items', 'product_id', 'products'],
  ['order_item_extras', 'order_item_id', 'order_items'], ['order_item_extras', 'extra_id', 'extras'],
  ['payments', 'order_id', 'orders'], ['product_extras', 'product_id', 'products'], ['product_extras', 'extra_id', 'extras'],
  ['category_extras', 'category_id', 'categories'], ['category_extras', 'extra_id', 'extras'],
] as const

const requiredFields = [
  ['categories', 'name'], ['products', 'name', 'price', 'category_id'], ['extras', 'name', 'price'],
  ['orders', 'user_id', 'status', 'total', 'created_at'], ['order_items', 'order_id', 'product_id', 'quantity', 'price_at_purchase'],
  ['order_item_extras', 'order_item_id', 'quantity', 'price_at_purchase'],
  ['payments', 'order_id', 'amount', 'method', 'status'],
] as const

const textRequired = new Set(['name', 'status', 'method'])
const quantityCondition = (name: string) => `${name} is not null and ${name} not between 1 and 99`

const positiveRules: Check[] = [
  {
    id: 'duplicates', title: 'Duplicados en claves declaradas', priority: 'Media',
    criterion: 'Como máximo una fila por nombre de categoría o par de asociación registrado.',
    rules: duplicateKeys.map(([table, ...columns]) => ({
      label: table,
      requires: [[table, ...columns]],
      sql: `select coalesce(sum(bucket.count), 0) as evaluated,
        coalesce(sum(bucket.count - 1), 0) as invalid,
        count(*) filter (where bucket.count > 1) as groups
        from (select count(*) from public.${table}
        where ${columns.map((column) => `${column} is not null`).join(' and ')}
        group by ${columns.join(', ')}) bucket`,
    })),
  },
  {
    id: 'orphans', title: 'Referencias huérfanas', priority: 'Alta',
    criterion: 'Cada referencia no nula debe resolver a un padre en el conjunto visible completo.',
    rules: foreignKeys.map(([table, column, target]) =>
      counter(`${table}.${column}`, [[table, column], [target, 'id']], `public.${table} r`,
        `not exists (select 1 from public.${target} p where p.id = r.${column})`,
        { where: `r.${column} is not null`, completeOnly: true })),
  },
  {
    id: 'required', title: 'Campos obligatorios', priority: 'Media',
    criterion: 'Los campos requeridos por el flujo deben estar presentes y sus textos no pueden quedar en blanco.',
    rules: requiredFields.map(([table, ...columns]) => simple(table, columns,
      columns.map((column) => textRequired.has(column) ? `(${column} is null or btrim(${column}) = '')` : `${column} is null`).join(' or '))),
  },
  {
    id: 'prices', title: 'Precios e importes negativos', priority: 'Alta',
    criterion: 'Precio de catálogo, precio histórico e importe de pago deben ser mayores o iguales a cero.',
    rules: [
      simple('products', ['price'], 'price < 0'), simple('extras', ['price'], 'price < 0'),
      perOrder('order_items', ['price_at_purchase'], 'r.price_at_purchase < 0'),
      perOrder('payments', ['amount'], 'r.amount < 0'),
      counter('order_item_extras', [['order_item_extras', 'price_at_purchase', 'order_item_id'], ['order_items', 'id', 'order_id'], ['orders', 'id', 'created_at']],
        'public.order_item_extras r join public.order_items i on i.id = r.order_item_id join public.orders o on o.id = i.order_id',
        'r.price_at_purchase < 0', { where: orderPeriod, windowed: true }),
    ],
  },
  {
    id: 'quantities', title: 'Cantidades y límites', priority: 'Media',
    criterion: 'El checkout y las asociaciones de extras usan cantidades enteras de 1 a 99.',
    rules: [
      perOrder('order_items', ['quantity'], quantityCondition('r.quantity')),
      counter('order_item_extras', [['order_item_extras', 'quantity', 'order_item_id'], ['order_items', 'id', 'order_id'], ['orders', 'id', 'created_at']],
        'public.order_item_extras r join public.order_items i on i.id = r.order_item_id join public.orders o on o.id = i.order_id',
        quantityCondition('r.quantity'), { where: orderPeriod, windowed: true }),
      simple('product_extras', ['max_quantity'], quantityCondition('max_quantity')),
      simple('category_extras', ['max_quantity'], quantityCondition('max_quantity')),
    ],
  },
  {
    id: 'totals', title: 'Consistencia de pedidos y totales', priority: 'Alta',
    criterion: 'Total igual a subtotal menos descuento más envío. En pedidos reconstruibles, validar líneas históricas y el único pago en estado inicial.',
    rules: [
      { ...perOrder('orders', ['total', 'subtotal', 'discount', 'delivery_fee'],
        'round(o.total::numeric, 2) is distinct from round((o.subtotal - o.discount + o.delivery_fee)::numeric, 2)',
        { orders: true }), label: 'Ecuación contable' },
      {
        label: 'Precios históricos de líneas y extras',
        requires: [['orders', 'id', 'total', 'delivery_fee', 'created_at'], ['order_items', 'id', 'order_id', 'quantity', 'price_at_purchase'], ['order_item_extras', 'order_item_id', 'quantity', 'price_at_purchase']],
        windowed: true, completeOnly: true,
        sql: `with checked as (
          select o.id, o.total, o.delivery_fee, sum(i.quantity * (i.price_at_purchase + coalesce(e.amount, 0))) as lines
          from public.orders o join public.order_items i on i.order_id = o.id
          left join lateral (
            select sum(x.quantity * x.price_at_purchase) as amount,
              bool_and(x.quantity is not null and x.quantity between 1 and 99
                and x.price_at_purchase is not null and x.price_at_purchase >= 0) as valid
            from public.order_item_extras x where x.order_item_id = i.id
          ) e on true
          where ${orderPeriod} and o.total is not null and o.delivery_fee is not null
          group by o.id, o.total, o.delivery_fee
          having bool_and(i.quantity is not null and i.quantity between 1 and 99
            and i.price_at_purchase is not null and i.price_at_purchase >= 0 and coalesce(e.valid, true))
        )
        select count(*) as evaluated, count(*) filter (where round(total::numeric, 2)
          is distinct from round((lines + delivery_fee)::numeric, 2)) as invalid from checked`,
      },
      {
        label: 'Pago único pendiente o en proceso',
        requires: [['orders', 'id', 'total', 'created_at'], ['payments', 'order_id', 'amount', 'status', 'method']],
        windowed: true, completeOnly: true,
        sql: `with eligible as (
          select o.id, o.total, min(p.amount) as amount
          from public.orders o join public.payments p on p.order_id = o.id
          where ${orderPeriod} and o.total is not null
          group by o.id, o.total
          having count(*) = 1 and bool_and(p.amount is not null and (
            (p.method = 'cash' and p.status = 'pending') or
            (p.method in ('card', 'transfer') and p.status = 'processing')
          ))
        )
        select count(*) as evaluated, count(*) filter (where round(total::numeric, 2)
          is distinct from round(amount::numeric, 2)) as invalid from eligible`,
      },
    ],
  },
  {
    id: 'allowed-values', title: 'Valores dentro del contrato', priority: 'Media',
    criterion: 'Aplicar estados de pedido vigentes y verificar tipo, destino, valor y vigencia de descuentos.',
    rules: [
      perOrder('orders', ['status'], "o.status is null or o.status not in ('pending', 'confirmed', 'preparing', 'in_transit', 'delivered', 'cancelled')", { orders: true }),
      simple('discounts', ['type', 'value', 'target_type', 'product_id', 'category_id', 'starts_at', 'ends_at'],
        `type is null or type not in ('percentage', 'fixed_amount')
        or value is null or value < 0 or (type = 'percentage' and value > 100)
        or target_type is null or target_type not in ('global', 'product', 'category')
        or (target_type = 'product' and (product_id is null or category_id is not null))
        or (target_type = 'category' and (category_id is null or product_id is not null))
        or (target_type = 'global' and (category_id is not null or product_id is not null))
        or (starts_at is not null and ends_at is not null and starts_at > ends_at)`),
    ],
  },
]

export const databaseStatements = [
  catalogSQL, trackedObjectSQL, ...inventoryCounts.values(), ...positiveRules.flatMap((check) => check.rules.map((rule) => rule.sql)),
]

const metadataChecks = [
  ['inventory', 'Inventario y conteos de tablas', 'Registrar las tablas observadas y contar únicamente filas autorizadas.'],
  ['constraints', 'Restricciones de integridad', 'Contrastar UNIQUE, CHECK, NOT NULL y claves foráneas con los controles esperados.'],
  ['schema-drift', 'Esquema versionado y observado', 'Comparar los objetos rastreados en las migraciones de negocio.'],
] as const

function unavailable(id: string, title: string, criterion: string, reason: string, source: 'postgres' | 'schema' = 'postgres'): ObservationDraft {
  return { id, title, criterion, evidence: reason, status: 'pendiente', source, coverage: 'Sin cobertura acreditada' }
}

function parseCount(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') throw new Error('No se recibió un conteo.')
  const count = Number(value)
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Conteo fuera del rango permitido.')
  return count
}

function scopeText(scope: Scope) {
  return scope.full ? 'Escaneo completo solicitado' : `Pedidos entre ${scope.from} (incluido) y ${scope.through} (excluido), UTC`
}

async function inBatches<T, R>(input: readonly T[], task: (value: T) => Promise<R>) {
  const output: R[] = []
  for (let index = 0; index < input.length; index += 4) {
    output.push(...await Promise.all(input.slice(index, index + 4).map(task)))
  }
  return output
}

async function inspectInventory(query: Query, tables: Table[], visibility: Visibility): Promise<ObservationDraft> {
  const counted = await inBatches(tables, async (table) => {
    const statement = inventoryCounts.get(table.table_name)
    if (!statement || !table.table_select) return { table, label: 'conteo no habilitado', complete: false }
    try {
      const [result] = await query(statement)
      const count = parseCount(result?.evaluated)
      const complete = visibility === 'complete' && !table.rls_active
      return { table, label: `${count} ${complete ? 'filas' : 'filas visibles'}`, complete, count }
    } catch {
      return { table, label: 'conteo no disponible', complete: false }
    }
  })
  const exact = counted.filter((entry) => entry.complete).length
  const countedSize = counted.filter((entry) => entry.count !== undefined).length
  const coverage = `${countedSize}/${tables.length} conteos disponibles; ${exact} con visibilidad completa. Inventario limitado a 100 tablas de public.`
  return {
    id: 'inventory', title: 'Inventario y conteos de tablas', source: 'postgres',
    criterion: 'Registrar tablas observadas y distinguir los conteos exactos de las filas visibles.',
    status: tables.length === 0 || countedSize === 0 ? 'pendiente' : exact === tables.length && tables.length < 100 ? 'conforme' : 'parcial',
    evidence: counted.map(({ table, label }) => `${table.table_name}: ${label}`).join(' · ').slice(0, 3000) || 'El catálogo no devolvió tablas de negocio.',
    coverage, metrics: [{ label: 'Tablas observadas', value: tables.length }, { label: 'Conteos completos', value: exact }],
  }
}

function sameColumns(observed: string[], expected: readonly string[]) {
  return [...observed].sort().join(',') === [...expected].sort().join(',')
}

function inspectConstraints(tables: Map<string, Table>): ObservationDraft {
  const missing: string[] = []
  const uninspected = new Set<string>()
  let expected = 0
  const evaluate = (table: string, label: string, predicate: (entry: Table) => boolean) => {
    expected += 1
    const entry = tables.get(table)
    if (!entry) uninspected.add(table)
    else if (!predicate(entry)) missing.push(label)
  }

  for (const [table, ...columns] of duplicateKeys) {
    evaluate(table, `${table} UNIQUE (${columns.join(',')})`, (entry) =>
      entry.constraints.some((constraint) => constraint.valid && ['u', 'p'].includes(constraint.kind) && sameColumns(constraint.columns, columns)))
  }
  for (const [table, column, target] of foreignKeys) {
    evaluate(table, `${table}.${column} FK → ${target}`, (entry) => entry.constraints.some((constraint) =>
      constraint.valid && constraint.kind === 'f' && sameColumns(constraint.columns, [column]) &&
      constraint.targetTable === target && sameColumns(constraint.targetColumns, ['id'])))
  }
  for (const [table, ...columns] of requiredFields) {
    for (const name of columns) evaluate(table, `${table}.${name} NOT NULL`, (entry) =>
      entry.columns.some((column) => column.name === name && column.required))
  }
  const requiredChecks = [
    ['products', 'price'], ['extras', 'price'], ['order_items', 'quantity'],
    ['order_item_extras', 'quantity'], ['product_extras', 'max_quantity'], ['category_extras', 'max_quantity'],
  ] as const
  for (const [table, field] of requiredChecks) {
    evaluate(table, `${table}.${field} CHECK`, (entry) =>
      entry.constraints.some((constraint) => constraint.kind === 'c' && constraint.valid && constraint.columns.includes(field)))
  }

  const invalidChecks = [...tables.values()].reduce((total, table) =>
    total + table.constraints.filter(({ kind, valid }) => kind === 'c' && !valid).length, 0)
  const details = [
    missing.length ? `Ausentes o sin validar: ${missing.join(' · ')}.` : '',
    uninspected.size ? `Tablas sin cotejo: ${[...uninspected].join(', ')}.` : '',
    invalidChecks ? `CHECK sin validación: ${invalidChecks}.` : '',
  ].filter(Boolean).join(' ')

  return {
    id: 'constraints', title: 'Restricciones de integridad', source: 'postgres',
    criterion: 'Las claves y campos requeridos deben tener la restricción esperada; el CHECK observado se coteja por columna y validación.',
    status: missing.length || invalidChecks ? 'no-conforme' : uninspected.size === 0 ? 'conforme' : 'parcial',
    evidence: details.slice(0, 3000) || 'Se localizaron las restricciones esperadas del inventario auditado.',
    coverage: `${expected} expectativas. La presencia de restricciones no evalúa su eficacia sobre datos existentes.`,
    metrics: [{ label: 'Restricciones con diferencias', value: missing.length + invalidChecks }],
    ...(missing.length || invalidChecks ? { priority: 'Media' as const, classification: 'confirmado' as const } : {}),
  }
}

// Declaraciones explícitas de las migraciones de negocio disponibles. La base original no está versionada aquí.
const trackedColumns = {
  addresses: { formatted_address: 'text', google_place_id: 'text', latitude: 'double precision', longitude: 'double precision', location_source: 'text', reference_note: 'text' },
  pickup_locations: {
    id: 'uuid', name: 'text', address: 'text', district: 'text', city: 'text', latitude: 'double precision',
    longitude: 'double precision', phone: 'text', opening_hours: 'text', is_active: 'boolean', sort_order: 'integer', created_at: 'timestamp with time zone',
  },
  orders: { pickup_location_id: 'uuid' },
  payments: { provider: 'text', provider_reference: 'text' },
  order_email_events: {
    id: 'uuid', order_id: 'uuid', user_id: 'uuid', event_type: 'text', status: 'text', recipient_email: 'text',
    resend_email_id: 'text', error_message: 'text', sent_at: 'timestamp with time zone', created_at: 'timestamp with time zone',
  },
}

async function inspectSchema(query: Query, tables: Map<string, Table>): Promise<ObservationDraft> {
  const missing = Object.entries(trackedColumns).flatMap(([table, expected]) => Object.entries(expected)
    .filter(([column, type]) => !tables.get(table)?.columns.some((entry) => entry.name === column && entry.type === type))
    .map(([column]) => `${table}.${column}`))
  const count = Object.values(trackedColumns).flatMap(Object.keys).length
  const objects = await query(trackedObjectSQL).catch(() => undefined)
  const missingObjects = objects?.filter((row) => row.present === false && typeof row.label === 'string').map((row) => row.label) ?? []
  const differences = missing.length + missingObjects.length
  const details = [
    missing.length ? `Columnas ausentes o con tipo distinto: ${missing.join(', ')}.` : '',
    missingObjects.length ? `Firmas o índices ausentes: ${missingObjects.join(', ')}.` : '',
    !objects?.length ? 'Firmas e índices pendientes de verificación.' : '',
  ].filter(Boolean).join(' ')
  return {
    id: 'schema-drift', title: 'Esquema versionado y observado', source: 'schema',
    criterion: 'Los objetos declarados en las migraciones rastreadas deben estar presentes en el catálogo.',
    status: differences ? 'no-conforme' : 'parcial',
    evidence: details || 'Coinciden las columnas, firmas e índices cotejados.',
    coverage: `${count} tipos de columna y ${objects?.length ?? 0} firmas o índices cotejados. La ausencia de la migración base deja pendiente la equivalencia global.`,
    reference: 'supabase/migrations/202606190001–003 y 202606200001–003',
    metrics: [{ label: 'Objetos con diferencias', value: differences }],
    ...(differences ? { priority: 'Media' as const, classification: 'confirmado' as const } : {}),
  }
}

async function runCheck(query: Query, check: Check, scope: Scope, visibility: Visibility, tables: Map<string, Table>): Promise<ObservationDraft> {
  const readings = await inBatches(check.rules, async (rule) => {
    const readable = rule.requires.every(([name, ...columns]) =>
      columns.every((column) => tables.get(name)?.columns.some((entry) => entry.name === column && entry.readable)))
    const complete = visibility === 'complete' && rule.requires.every(([name]) => tables.get(name)?.rls_active === false)
    if (!readable || (rule.completeOnly && !complete)) return { rule, complete, evaluated: null }
    try {
      const [row] = await query(rule.sql, rule.windowed ? [scope.full ? 1 : 0, scope.from, scope.through] : undefined)
      return { rule, complete, evaluated: parseCount(row?.evaluated), invalid: parseCount(row?.invalid),
        groups: row?.groups === undefined ? undefined : parseCount(row.groups) }
    } catch {
      return { rule, complete, evaluated: null }
    }
  })
  const evaluated = readings.reduce((sum, item) => sum + (item.evaluated ?? 0), 0)
  const invalid = readings.reduce((sum, item) => sum + (item.invalid ?? 0), 0)
  const done = readings.filter((item) => item.evaluated !== null)
  const status = invalid > 0 ? 'no-conforme' : evaluated === 0 ? 'pendiente'
    : readings.every((item) => item.complete && item.evaluated) ? 'conforme' : 'parcial'
  const coverage = [
    `${done.length}/${readings.length} consultas disponibles`,
    ...(readings.some(({ complete }) => !complete) ? ['cobertura limitada a filas visibles o sin acceso'] : []),
    ...(readings.some(({ rule }) => rule.windowed) ? [scopeText(scope)] : []),
    ...(readings.some(({ rule }) => !rule.windowed) ? ['tablas sin ventana: alcance completo visible'] : []),
  ].join(' · ')

  return {
    id: check.id, title: check.title, source: 'postgres', criterion: check.criterion, status, coverage,
    evidence: readings.map(({ rule, evaluated, invalid, groups }) => evaluated === null
      ? `${rule.label}: sin cobertura.`
      : `${rule.label}: ${invalid} incidencias de ${evaluated} evaluaciones${groups === undefined ? '' : ` en ${groups} grupos duplicados`}.`).join(' ').slice(0, 3000),
    metrics: [{ label: 'Evaluaciones', value: evaluated }, { label: 'Incidencias', value: invalid }],
    ...(invalid > 0 ? { priority: check.priority, classification: 'confirmado' as const } : {}),
  }
}

export async function collectDatabase(query: Query | undefined, scope: Scope, visibility: Visibility): Promise<ObservationDraft[]> {
  const missingSource = (reason: string) => [
    ...metadataChecks.map(([id, title, criterion]) => unavailable(id, title, criterion, reason, id === 'schema-drift' ? 'schema' : 'postgres')),
    ...positiveRules.map(({ id, title, criterion }) => unavailable(id, title, criterion, reason)),
  ]
  if (!query) return missingSource('No hay una conexión PostgreSQL de solo lectura habilitada para el ambiente.')
  let observed: Table[]
  try {
    observed = await query(catalogSQL) as unknown as Table[]
  } catch {
    return missingSource('El catálogo no pudo consultarse con los permisos o el tiempo disponible.')
  }
  if (observed.length === 0) return missingSource('El catálogo no devolvió tablas de negocio.')

  const tables = new Map(observed.map((table) => [table.table_name, table]))
  const inventory = await inspectInventory(query, observed, visibility)
  const dataChecks: ObservationDraft[] = []
  for (const check of positiveRules) dataChecks.push(await runCheck(query, check, scope, visibility, tables))
  return [inventory, inspectConstraints(tables), await inspectSchema(query, tables), ...dataChecks]
}
