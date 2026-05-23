import type { SupabaseClient } from '@supabase/supabase-js'

export interface ShopCategory {
  id: string
  name: string
}

export interface ShopProduct {
  id: string
  name: string
  description?: string | null
  price: number
  original_price?: number | null
  discount_percent?: number | null
  image_url?: string | null
  category_id: string
  extras?: ProductExtraOption[]
}

export interface ProductDetail {
  id: string
  name: string
  description?: string | null
  price: number
  original_price?: number | null
  discount_percent?: number | null
  image_url?: string | null
  is_available: boolean
  category?: {
    name: string
  } | null
  extras?: ProductExtraOption[]
}

interface DiscountFields {
  type?: string | null
  value?: number | string | null
  target_type?: string | null
}

export interface ProductExtraOption {
  id: string
  name: string
  description?: string | null
  price: number
  image_url?: string | null
  max_quantity: number
}

function normalizeCategory(category?: unknown) {
  return Array.isArray(category) ? category[0] || null : category || null
}

function applyDiscount<T extends { price: number | string; discount?: DiscountFields | DiscountFields[] | null }>(
  product: T,
) {
  const originalPrice = Number(product.price)
  const discount = normalizeCategory(product.discount) as DiscountFields | null
  const discountValue = Number(discount?.value || 0)
  const discountAmount =
    discount && discountValue > 0
      ? discount.type === 'fixed_amount'
        ? Math.min(discountValue, originalPrice)
        : originalPrice * (Math.min(discountValue, 100) / 100)
      : 0
  const finalPrice = Number((originalPrice - discountAmount).toFixed(2))

  return {
    ...product,
    price: finalPrice,
    original_price: discountAmount > 0 ? originalPrice : null,
    discount_percent:
      discountAmount > 0 ? Number(((discountAmount / originalPrice) * 100).toFixed(0)) : 0,
  }
}

function mapProductExtras(rows: Array<Record<string, unknown>>, productId: string) {
  return rows
    .filter((row) => row.product_id === productId)
    .map((row) => {
      const extra = normalizeCategory(row.extra) as Record<string, unknown> | null
      if (!extra) return null

      return {
        id: String(extra.id),
        name: String(extra.name),
        description: typeof extra.description === 'string' ? extra.description : null,
        price: Number(extra.price || 0),
        image_url: typeof extra.image_url === 'string' ? extra.image_url : null,
        max_quantity: Number(row.max_quantity || 3),
      }
    })
    .filter(Boolean) as ProductExtraOption[]
}

function mapAvailableExtras(
  productRows: Array<Record<string, unknown>>,
  categoryRows: Array<Record<string, unknown>>,
  productId: string,
  categoryId: string,
) {
  const extrasById = new Map<string, ProductExtraOption>()

  for (const extra of mapCategoryExtras(categoryRows, categoryId)) {
    extrasById.set(extra.id, extra)
  }

  for (const extra of mapProductExtras(productRows, productId)) {
    extrasById.set(extra.id, extra)
  }

  return Array.from(extrasById.values())
}

function mapCategoryExtras(rows: Array<Record<string, unknown>>, categoryId: string) {
  return rows
    .filter((row) => row.category_id === categoryId)
    .map((row) => {
      const extra = normalizeCategory(row.extra) as Record<string, unknown> | null
      if (!extra) return null

      return {
        id: String(extra.id),
        name: String(extra.name),
        description: typeof extra.description === 'string' ? extra.description : null,
        price: Number(extra.price || 0),
        image_url: typeof extra.image_url === 'string' ? extra.image_url : null,
        max_quantity: Number(row.max_quantity || 3),
      }
    })
    .filter(Boolean) as ProductExtraOption[]
}

export async function getShopCatalog(supabase: SupabaseClient) {
  const today = new Date().toISOString().slice(0, 10)
  const [
    categoriesResult,
    productsResult,
    discountsResult,
    productExtrasResult,
    categoryExtrasResult,
  ] = await Promise.all([
    supabase
      .from('categories')
      .select('id, name')
      .eq('is_active', true)
      .order('order_index', { ascending: true }),
    supabase
      .from('products')
      .select('id, name, description, price, image_url, category_id')
      .eq('is_available', true)
      .order('order_index', { ascending: true }),
    supabase
      .from('discounts')
      .select('id, type, value, target_type, category_id, product_id')
      .eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${today}`)
      .or(`ends_at.is.null,ends_at.gte.${today}`),
    supabase
      .from('product_extras')
      .select('product_id, max_quantity, extra:extras(id, name, description, price, image_url)')
      .order('created_at', { ascending: true }),
    supabase
      .from('category_extras')
      .select('category_id, max_quantity, extra:extras(id, name, description, price, image_url)')
      .order('created_at', { ascending: true }),
  ])

  if (categoriesResult.error) throw categoriesResult.error
  if (productsResult.error) throw productsResult.error
  if (discountsResult.error) throw discountsResult.error
  if (productExtrasResult.error) throw productExtrasResult.error
  if (categoryExtrasResult.error) throw categoryExtrasResult.error

  const discounts = (discountsResult.data || []) as Array<DiscountFields & {
    category_id?: string | null
    product_id?: string | null
  }>

  return {
    categories: (categoriesResult.data || []) as ShopCategory[],
    products: ((productsResult.data || []) as ShopProduct[]).map((product) => {
      const discount =
        discounts.find((item) => item.target_type === 'product' && item.product_id === product.id) ||
        discounts.find((item) => item.target_type === 'category' && item.category_id === product.category_id) ||
        discounts.find((item) => item.target_type === 'global') ||
        null

      return {
        ...(applyDiscount({ ...product, discount }) as ShopProduct),
        extras: mapAvailableExtras(
          (productExtrasResult.data || []) as Array<Record<string, unknown>>,
          (categoryExtrasResult.data || []) as Array<Record<string, unknown>>,
          product.id,
          product.category_id,
        ),
      }
    }),
  }
}

export async function getProductDetail(supabase: SupabaseClient, productId: string) {
  const today = new Date().toISOString().slice(0, 10)
  const [productResult, discountsResult, productExtrasResult] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, description, price, image_url, is_available, category_id, category:category_id(name)')
      .eq('id', productId)
      .maybeSingle(),
    supabase
      .from('discounts')
      .select('id, type, value, target_type, category_id, product_id')
      .eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${today}`)
      .or(`ends_at.is.null,ends_at.gte.${today}`),
    supabase
      .from('product_extras')
      .select('product_id, max_quantity, extra:extras(id, name, description, price, image_url)')
      .eq('product_id', productId)
      .order('created_at', { ascending: true }),
  ])

  if (productResult.error) throw productResult.error
  if (discountsResult.error) throw discountsResult.error
  if (productExtrasResult.error) throw productExtrasResult.error
  if (!productResult.data) return null

  const product = productResult.data as unknown as ProductDetail & { category_id: string }
  const { data: categoryExtrasData, error: categoryExtrasError } = await supabase
    .from('category_extras')
    .select('category_id, max_quantity, extra:extras(id, name, description, price, image_url)')
    .eq('category_id', product.category_id)
    .order('created_at', { ascending: true })

  if (categoryExtrasError) throw categoryExtrasError

  const discounts = (discountsResult.data || []) as Array<DiscountFields & {
    category_id?: string | null
    product_id?: string | null
  }>
  const discount =
    discounts.find((item) => item.target_type === 'product' && item.product_id === product.id) ||
    discounts.find((item) => item.target_type === 'category' && item.category_id === product.category_id) ||
    discounts.find((item) => item.target_type === 'global') ||
    null

  return {
    ...(applyDiscount({ ...product, discount }) as ProductDetail),
    extras: mapAvailableExtras(
      (productExtrasResult.data || []) as Array<Record<string, unknown>>,
      (categoryExtrasData || []) as Array<Record<string, unknown>>,
      product.id,
      product.category_id,
    ),
  }
}
