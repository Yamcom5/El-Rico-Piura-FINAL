export const CATEGORY_IDS = {
  ceviches: '11111111-1111-4111-8111-111111111111',
  bebidas: '22222222-2222-4222-8222-222222222222',
} as const

export const PRODUCT_IDS = {
  ceviche: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  arroz: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  chicha: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
} as const

export const categories = [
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

export const products = [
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
    description: 'Arroz norte?o con mariscos de prueba',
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

export const extras = [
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

export const productExtras = [
  {
    product_id: PRODUCT_IDS.ceviche,
    extra_id: extras[0].id,
    max_quantity: 2,
    extra: extras[0],
  },
]

export const categoryExtras = [
  {
    category_id: CATEGORY_IDS.ceviches,
    extra_id: extras[0].id,
    max_quantity: 2,
    extra: extras[0],
  },
]

export const discounts = []
