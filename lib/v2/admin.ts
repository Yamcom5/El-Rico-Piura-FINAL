import type { SupabaseClient } from '@supabase/supabase-js'
import type { CustomerOrderAddressV2, CustomerOrderItemExtraV2, CustomerPaymentV2 } from '@/lib/v2/orders'
import type { PickupLocationV2 } from '@/lib/v2/pickup-locations'

export interface AdminOrderV2 {
  id: string
  status: string
  total: number
  created_at: string
  user_id: string
}

export interface AdminOrderDetailV2 {
  id: string
  user_id: string
  address_id: string | null
  pickup_location_id: string | null
  status: string
  subtotal: number | null
  delivery_fee: number | null
  discount: number | null
  total: number
  notes: string | null
  created_at: string
  estimated_delivery_time?: string | null
}

export interface AdminCustomerProfile {
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

export interface AdminDashboardStats {
  totalOrders: number
  totalRevenue: number
  totalCustomers: number
  totalProducts: number
  recentOrders: AdminOrderV2[]
}

export interface AdminCategoryV2 {
  id: string
  name: string
  description?: string | null
  is_active: boolean
}

export interface AdminProductV2 {
  id: string
  name: string
  price: number
  category_id: string
  description?: string | null
  image_url?: string | null
  is_available: boolean
}

export interface AdminExtraV2 {
  id: string
  name: string
  description?: string | null
  price: number
  image_url?: string | null
  is_active: boolean
}

export interface AdminCategoryExtraLinkV2 {
  category_id: string
  extra_id: string
  max_quantity: number
}

export interface AdminProductExtraLinkV2 {
  product_id: string
  extra_id: string
  max_quantity: number
}

export interface AdminDiscountV2 {
  id: string
  name: string
  description?: string | null
  type: 'percentage' | 'fixed_amount'
  value: number
  target_type: 'category' | 'product' | 'global'
  category_id?: string | null
  product_id?: string | null
  starts_at?: string | null
  ends_at?: string | null
  is_active: boolean
}

export interface AdminCustomerV2 {
  id: string
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  email?: string | null
  created_at?: string | null
  last_sign_in_at?: string | null
}

export interface AdminReportOrderV2 {
  total: number | null
  subtotal: number | null
  discount: number | null
  delivery_fee: number | null
  created_at: string
}

export interface AdminReportExtraSaleV2 {
  name: string
  quantity: number
  price_at_purchase: number
}

export async function getAdminOrders(supabase: SupabaseClient) {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data || []) as AdminOrderV2[]
}

/** Not scoped by user_id — admins can read any order (relies on existing RLS for the administrador role). */
export async function getAdminOrderBundle(supabase: SupabaseClient, orderId: string) {
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError) throw orderError
  if (!orderData) return null

  const order = orderData as AdminOrderDetailV2

  const [itemsResult, paymentsResult, profileResult, addressResult, pickupLocationResult] = await Promise.all([
    supabase
      .from('order_items')
      .select('id, product_id, quantity, price_at_purchase, product:product_id(name)')
      .eq('order_id', orderId),
    supabase.from('payments').select('id, method, status, amount').eq('order_id', orderId),
    supabase.from('profiles').select('first_name, last_name, phone').eq('id', order.user_id).maybeSingle(),
    order.address_id
      ? supabase
          .from('addresses')
          .select('street, number, apartment, district, city, phone')
          .eq('id', order.address_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    order.pickup_location_id
      ? supabase
          .from('pickup_locations')
          .select('id, name, address, district, city, phone, opening_hours')
          .eq('id', order.pickup_location_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])

  if (itemsResult.error) throw itemsResult.error
  if (paymentsResult.error) throw paymentsResult.error
  if (profileResult.error) throw profileResult.error
  if (addressResult.error) throw addressResult.error
  if (pickupLocationResult.error) throw pickupLocationResult.error

  const items = ((itemsResult.data || []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    product_id: String(row.product_id),
    quantity: Number(row.quantity),
    price_at_purchase: Number(row.price_at_purchase),
    product: (Array.isArray(row.product) ? row.product[0] : row.product) as { name: string } | null,
  }))
  const itemIds = items.map((item) => item.id)
  const extrasResult = itemIds.length > 0
    ? await supabase
        .from('order_item_extras')
        .select('id, order_item_id, name, quantity, price_at_purchase')
        .in('order_item_id', itemIds)
    : { data: [] as CustomerOrderItemExtraV2[], error: null }

  if (extrasResult.error) throw extrasResult.error

  const extrasByItem = new Map<string, CustomerOrderItemExtraV2[]>()
  for (const extra of (extrasResult.data || []) as CustomerOrderItemExtraV2[]) {
    const current = extrasByItem.get(extra.order_item_id) || []
    current.push(extra)
    extrasByItem.set(extra.order_item_id, current)
  }

  return {
    order,
    items: items.map((item) => ({ ...item, extras: extrasByItem.get(item.id) || [] })),
    payments: (paymentsResult.data || []) as CustomerPaymentV2[],
    profile: (profileResult.data as AdminCustomerProfile | null) || null,
    address: (addressResult.data as CustomerOrderAddressV2 | null) || null,
    pickupLocation: (pickupLocationResult.data as Pick<PickupLocationV2, 'id' | 'name' | 'address' | 'district' | 'city' | 'phone' | 'opening_hours'> | null) || null,
  }
}

export async function getAdminDashboardStats(supabase: SupabaseClient): Promise<AdminDashboardStats> {
  const [ordersResult, customersResult, productsResult] = await Promise.all([
    supabase.from('orders').select('id, status, total, created_at, user_id'),
    supabase.from('profiles').select('id').eq('role', 'cliente'),
    supabase.from('products').select('id'),
  ])

  if (ordersResult.error) throw ordersResult.error
  if (customersResult.error) throw customersResult.error
  if (productsResult.error) throw productsResult.error

  const orders = (ordersResult.data || []) as AdminOrderV2[]
  const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0)
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)

  return {
    totalOrders: orders.length,
    totalRevenue,
    totalCustomers: customersResult.data?.length || 0,
    totalProducts: productsResult.data?.length || 0,
    recentOrders,
  }
}

export async function getAdminProductsData(supabase: SupabaseClient) {
  const [productsResult, categoriesResult] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('categories').select('id, name, description, is_active').order('order_index'),
  ])

  if (productsResult.error) throw productsResult.error
  if (categoriesResult.error) throw categoriesResult.error

  return {
    products: (productsResult.data || []) as AdminProductV2[],
    categories: (categoriesResult.data || []) as AdminCategoryV2[],
  }
}

export async function getAdminCategories(supabase: SupabaseClient) {
  const { data, error } = await supabase.from('categories').select('*').order('order_index', { ascending: true })
  if (error) throw error
  return (data || []) as AdminCategoryV2[]
}

export async function getAdminPickupLocations(supabase: SupabaseClient) {
  const { data, error } = await supabase.from('pickup_locations').select('*').order('sort_order', { ascending: true })
  if (error) throw error
  return (data || []) as PickupLocationV2[]
}

export async function getAdminExtrasData(supabase: SupabaseClient) {
  const [extrasResult, categoriesResult, productsResult, categoryLinksResult, productLinksResult] = await Promise.all([
    supabase.from('extras').select('*').order('order_index'),
    supabase.from('categories').select('id, name').order('order_index'),
    supabase.from('products').select('id, name, category_id').order('name'),
    supabase.from('category_extras').select('category_id, extra_id, max_quantity'),
    supabase.from('product_extras').select('product_id, extra_id, max_quantity'),
  ])

  if (extrasResult.error) throw extrasResult.error
  if (categoriesResult.error) throw categoriesResult.error
  if (productsResult.error) throw productsResult.error
  if (categoryLinksResult.error) throw categoryLinksResult.error
  if (productLinksResult.error) throw productLinksResult.error

  return {
    extras: (extrasResult.data || []) as AdminExtraV2[],
    categories: (categoriesResult.data || []) as Array<{ id: string; name: string }>,
    products: (productsResult.data || []) as Array<{ id: string; name: string; category_id: string }>,
    categoryLinks: (categoryLinksResult.data || []) as AdminCategoryExtraLinkV2[],
    productLinks: (productLinksResult.data || []) as AdminProductExtraLinkV2[],
  }
}

export async function getAdminDiscountsData(supabase: SupabaseClient) {
  const [discountsResult, categoriesResult, productsResult] = await Promise.all([
    supabase.from('discounts').select('*').order('created_at', { ascending: false }),
    supabase.from('categories').select('id, name').order('name'),
    supabase.from('products').select('id, name').order('name'),
  ])

  if (discountsResult.error) throw discountsResult.error
  if (categoriesResult.error) throw categoriesResult.error
  if (productsResult.error) throw productsResult.error

  return {
    discounts: (discountsResult.data || []) as AdminDiscountV2[],
    categories: (categoriesResult.data || []) as Array<{ id: string; name: string }>,
    products: (productsResult.data || []) as Array<{ id: string; name: string }>,
  }
}

export async function getAdminCustomers(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('get_admin_customers')
  if (error) throw error
  return (data || []) as AdminCustomerV2[]
}

/** Drops the unused order_item->order nested join the old report query carried — never read by the report view. */
export async function getAdminReportData(supabase: SupabaseClient) {
  const [ordersResult, extrasResult, customersResult] = await Promise.all([
    supabase
      .from('orders')
      .select('total, subtotal, discount, delivery_fee, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('order_item_extras').select('name, quantity, price_at_purchase'),
    supabase.from('profiles').select('id').eq('role', 'cliente'),
  ])

  if (ordersResult.error) throw ordersResult.error
  if (extrasResult.error) throw extrasResult.error
  if (customersResult.error) throw customersResult.error

  return {
    orders: (ordersResult.data || []) as AdminReportOrderV2[],
    extras: (extrasResult.data || []) as AdminReportExtraSaleV2[],
    totalCustomers: customersResult.data?.length || 0,
  }
}
