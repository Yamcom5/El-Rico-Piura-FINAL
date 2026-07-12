import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Vmejorada catalog data-access. Fresh implementation (not imported from lib/products.ts)
 * but mirrors its exact query shape and discount/extras precedence rules, since that
 * business behavior must stay identical to what app/api/checkout's RPC re-validates.
 */

export interface CatalogCategory {
  id: string
  name: string
}

export interface CatalogExtra {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  max_quantity: number
}

export interface CatalogProduct {
  id: string
  name: string
  description?: string | null
  price: number
  original_price: number | null
  discount_percent: number
  image_url?: string | null
  category_id: string
  extras: CatalogExtra[]
}

export interface ProductDetailV2 extends CatalogProduct {
  is_available: boolean
  categoryName: string | null
}

interface RawDiscount {
  type?: string | null
  value?: number | string | null
  target_type?: string | null
  category_id?: string | null
  product_id?: string | null
}

const PRODUCT_EXTRAS_SELECT = 'product_id, max_quantity, extra:extras(id, name, description, price, image_url)'
const CATEGORY_EXTRAS_SELECT = 'category_id, max_quantity, extra:extras(id, name, description, price, image_url)'

/** product-level discount wins, then category-level, then a global one. First match only — never stacked. */
function pickDiscount(discounts: RawDiscount[], productId: string, categoryId: string) {
  return (
    discounts.find((d) => d.target_type === 'product' && d.product_id === productId) ||
    discounts.find((d) => d.target_type === 'category' && d.category_id === categoryId) ||
    discounts.find((d) => d.target_type === 'global') ||
    null
  )
}

function priceWithDiscount(rawPrice: number, discount: RawDiscount | null) {
  const value = Number(discount?.value || 0)
  if (!discount || value <= 0) {
    return { price: rawPrice, original_price: null as number | null, discount_percent: 0 }
  }
  const amount = discount.type === 'fixed_amount' ? Math.min(value, rawPrice) : rawPrice * (Math.min(value, 100) / 100)
  const price = Number((rawPrice - amount).toFixed(2))
  return {
    price,
    original_price: amount > 0 ? rawPrice : null,
    discount_percent: amount > 0 ? Number(((amount / rawPrice) * 100).toFixed(0)) : 0,
  }
}

function normalizeSingle(value: unknown) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}

function mapExtraRows(rows: Array<Record<string, unknown>>, idField: 'product_id' | 'category_id', idValue: string) {
  return rows
    .filter((row) => row[idField] === idValue)
    .map((row) => {
      const extra = normalizeSingle(row.extra) as Record<string, unknown> | null
      if (!extra) return null
      return {
        id: String(extra.id),
        name: String(extra.name),
        description: typeof extra.description === 'string' ? extra.description : null,
        price: Number(extra.price || 0),
        image_url: typeof extra.image_url === 'string' ? extra.image_url : null,
        max_quantity: Number(row.max_quantity || 3),
      } satisfies CatalogExtra
    })
    .filter((extra): extra is CatalogExtra => extra !== null)
}

/** Category-level extras first, product-level links override by id (product-specific max_quantity wins when both exist). */
function mergeExtras(
  productExtraRows: Array<Record<string, unknown>>,
  categoryExtraRows: Array<Record<string, unknown>>,
  productId: string,
  categoryId: string,
) {
  const byId = new Map<string, CatalogExtra>()
  for (const extra of mapExtraRows(categoryExtraRows, 'category_id', categoryId)) byId.set(extra.id, extra)
  for (const extra of mapExtraRows(productExtraRows, 'product_id', productId)) byId.set(extra.id, extra)
  return Array.from(byId.values())
}

function mapProductRow(
  product: Record<string, unknown>,
  discountRows: RawDiscount[],
  extras: CatalogExtra[],
): CatalogProduct {
  const productId = String(product.id)
  const categoryId = String(product.category_id)
  const discount = pickDiscount(discountRows, productId, categoryId)
  const pricing = priceWithDiscount(Number(product.price), discount)

  return {
    id: productId,
    name: String(product.name),
    description: product.description as string | null,
    image_url: product.image_url as string | null,
    category_id: categoryId,
    ...pricing,
    extras,
  }
}

export async function getCatalog(supabase: SupabaseClient) {
  const today = new Date().toISOString().slice(0, 10)
  const [categories, products, discounts, productExtras, categoryExtras] = await Promise.all([
    supabase.from('categories').select('id, name').eq('is_active', true).order('order_index', { ascending: true }),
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
    supabase.from('product_extras').select(PRODUCT_EXTRAS_SELECT),
    supabase.from('category_extras').select(CATEGORY_EXTRAS_SELECT),
  ])

  if (categories.error) throw categories.error
  if (products.error) throw products.error
  if (discounts.error) throw discounts.error
  if (productExtras.error) throw productExtras.error
  if (categoryExtras.error) throw categoryExtras.error

  const discountRows = (discounts.data || []) as RawDiscount[]
  const productExtraRows = (productExtras.data || []) as Array<Record<string, unknown>>
  const categoryExtraRows = (categoryExtras.data || []) as Array<Record<string, unknown>>

  const mappedProducts: CatalogProduct[] = ((products.data || []) as Array<Record<string, unknown>>).map((product) =>
    mapProductRow(
      product,
      discountRows,
      mergeExtras(productExtraRows, categoryExtraRows, String(product.id), String(product.category_id)),
    ),
  )

  return {
    categories: (categories.data || []) as CatalogCategory[],
    products: mappedProducts,
  }
}

export async function getFeaturedProducts(supabase: SupabaseClient, limit = 8) {
  const today = new Date().toISOString().slice(0, 10)
  const [products, discounts] = await Promise.all([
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
  ])

  if (products.error) throw products.error
  if (discounts.error) throw discounts.error

  const discountRows = (discounts.data || []) as RawDiscount[]

  return ((products.data || []) as Array<Record<string, unknown>>)
    .map((product) => mapProductRow(product, discountRows, []))
    .sort((a, b) => (b.discount_percent || 0) - (a.discount_percent || 0))
    .slice(0, limit)
}

export async function getProductDetail(supabase: SupabaseClient, productId: string): Promise<ProductDetailV2 | null> {
  const today = new Date().toISOString().slice(0, 10)
  const [productResult, discounts, productExtras] = await Promise.all([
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
    supabase.from('product_extras').select(PRODUCT_EXTRAS_SELECT).eq('product_id', productId),
  ])

  if (productResult.error) throw productResult.error
  if (discounts.error) throw discounts.error
  if (productExtras.error) throw productExtras.error
  if (!productResult.data) return null

  const product = productResult.data as Record<string, unknown>
  const categoryId = String(product.category_id)

  const { data: categoryExtraRows, error: categoryExtrasError } = await supabase
    .from('category_extras')
    .select(CATEGORY_EXTRAS_SELECT)
    .eq('category_id', categoryId)

  if (categoryExtrasError) throw categoryExtrasError

  const discountRows = (discounts.data || []) as RawDiscount[]
  const discount = pickDiscount(discountRows, productId, categoryId)
  const pricing = priceWithDiscount(Number(product.price), discount)
  const category = normalizeSingle(product.category) as { name?: string } | null

  return {
    id: String(product.id),
    name: String(product.name),
    description: product.description as string | null,
    image_url: product.image_url as string | null,
    category_id: categoryId,
    is_available: Boolean(product.is_available),
    categoryName: category?.name ?? null,
    ...pricing,
    extras: mergeExtras(
      (productExtras.data || []) as Array<Record<string, unknown>>,
      (categoryExtraRows || []) as Array<Record<string, unknown>>,
      productId,
      categoryId,
    ),
  }
}
