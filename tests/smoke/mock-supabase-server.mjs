import http from 'node:http'
import { URL } from 'node:url'

const port = Number(process.env.MOCK_SUPABASE_PORT || 54321)

const CATEGORY_IDS = {
  ceviches: '11111111-1111-4111-8111-111111111111',
  bebidas: '22222222-2222-4222-8222-222222222222',
}

const PRODUCT_IDS = {
  ceviche: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  arroz: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  chicha: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
}

const categories = [
  {
    id: CATEGORY_IDS.ceviches,
    name: 'Ceviches',
    description: 'Platos marinos de prueba',
    is_active: true,
    order_index: 1,
  },
  {
    id: CATEGORY_IDS.bebidas,
    name: 'Bebidas',
    description: 'Bebidas de prueba',
    is_active: true,
    order_index: 2,
  },
]

const products = [
  {
    id: PRODUCT_IDS.ceviche,
    name: 'Ceviche Clasico',
    description: 'Pescado fresco con limon y cancha',
    price: 28.5,
    image_url: '/menu/ceviche.png',
    is_available: true,
    category_id: CATEGORY_IDS.ceviches,
    order_index: 1,
    created_at: '2026-01-01T00:00:00.000Z',
    category: { name: 'Ceviches' },
  },
  {
    id: PRODUCT_IDS.arroz,
    name: 'Arroz con Mariscos',
    description: 'Arroz norteno con mariscos de prueba',
    price: 32,
    image_url: '/menu/ceviche.png',
    is_available: true,
    category_id: CATEGORY_IDS.ceviches,
    order_index: 2,
    created_at: '2026-01-01T00:00:00.000Z',
    category: { name: 'Ceviches' },
  },
  {
    id: PRODUCT_IDS.chicha,
    name: 'Chicha Morada',
    description: 'Bebida morada de prueba',
    price: 8,
    image_url: '/menu/ceviche.png',
    is_available: true,
    category_id: CATEGORY_IDS.bebidas,
    order_index: 3,
    created_at: '2026-01-01T00:00:00.000Z',
    category: { name: 'Bebidas' },
  },
]

const extras = [
  {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    name: 'Cancha extra',
    description: 'Extra de prueba',
    price: 3,
    image_url: null,
    is_active: true,
    order_index: 1,
  },
]

const productExtras = [
  {
    product_id: PRODUCT_IDS.ceviche,
    extra_id: extras[0].id,
    max_quantity: 2,
    extra: extras[0],
  },
]

const categoryExtras = [
  {
    category_id: CATEGORY_IDS.ceviches,
    extra_id: extras[0].id,
    max_quantity: 2,
    extra: extras[0],
  },
]

const discounts = []

function writeJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, prefer',
    'access-control-allow-methods': 'GET, OPTIONS',
    ...extraHeaders,
  })
  res.end(JSON.stringify(payload))
  return status
}

function filterRows(rows, searchParams) {
  let result = [...rows]

  for (const [key, value] of searchParams.entries()) {
    if (key === 'select' || key === 'order' || key === 'or' || key === 'limit') continue
    if (value.startsWith('eq.')) {
      const expected = value.slice(3)
      result = result.filter((row) => String(row[key]) === expected)
    }
  }

  if (searchParams.has('limit')) {
    const limit = Number(searchParams.get('limit'))
    if (Number.isInteger(limit) && limit >= 0) result = result.slice(0, limit)
  }

  return result
}

function getTableRows(table) {
  if (table === 'categories') return categories
  if (table === 'products') return products
  if (table === 'discounts') return discounts
  if (table === 'product_extras') return productExtras
  if (table === 'category_extras') return categoryExtras
  if (table === 'extras') return extras
  return null
}

function wantsObject(req, searchParams) {
  const accept = req.headers.accept || ''
  return accept.includes('application/vnd.pgrst.object+json') || searchParams.get('limit') === '1'
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`)
  let status = 404

  try {
    if (req.method === 'OPTIONS') {
      status = writeJson(res, 204, null)
      return
    }

    if (req.method !== 'GET') {
      status = writeJson(res, 405, { error: 'Mock Supabase is read-only for smoke tests.' })
      return
    }

    if (url.pathname === '/__mock/health') {
      status = writeJson(res, 200, { status: 'ok', service: 'mock-supabase' })
      return
    }

    if (url.pathname === '/auth/v1/user') {
      status = writeJson(res, 401, { message: 'No mock session.' })
      return
    }

    if (url.pathname.startsWith('/rest/v1/')) {
      const table = decodeURIComponent(url.pathname.replace('/rest/v1/', '').split('/')[0])
      const rows = getTableRows(table)

      if (!rows) {
        status = writeJson(res, 404, { error: `Unsupported mock table: ${table}` })
        return
      }

      const filtered = filterRows(rows, url.searchParams)
      const payload = wantsObject(req, url.searchParams) ? filtered[0] ?? null : filtered
      status = writeJson(res, 200, payload, { 'content-range': `0-${Math.max(filtered.length - 1, 0)}/${filtered.length}` })
      return
    }

    status = writeJson(res, 404, { error: 'Unsupported mock route.' })
  } finally {
    const pathname = url.pathname
    console.log(`${req.method} ${pathname} ${status}`)
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Mock Supabase listening on 0.0.0.0:${port}`)
})

function shutdown() {
  server.close(() => process.exit(0))
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

