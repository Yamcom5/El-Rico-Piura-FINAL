import type { SupabaseClient } from '@supabase/supabase-js'

export interface AdminCategory {
  id: string
  name: string
}

export interface AdminProduct {
  id: string
  name: string
  price: number
  category_id: string
  description?: string
  image_url?: string
  is_available: boolean
}

export interface AdminOrder {
  id: string
  status: string
  total: number
  created_at: string
  user_id: string
}

export interface AdminReportOrder {
  total: number | null
  subtotal: number | null
  discount: number | null
  delivery_fee: number | null
  created_at: string
}

export interface AdminReportExtraSale {
  name: string
  quantity: number
  price_at_purchase: number
}

export interface AdminCustomer {
  id: string
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  email?: string | null
  created_at?: string | null
  last_sign_in_at?: string | null
}

export async function getAdminProductsData(supabase: SupabaseClient) {
  const [productsResult, categoriesResult] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('categories').select('id, name'),
  ])

  if (productsResult.error) throw productsResult.error
  if (categoriesResult.error) throw categoriesResult.error

  return {
    products: (productsResult.data || []) as AdminProduct[],
    categories: (categoriesResult.data || []) as AdminCategory[],
  }
}

export async function getAdminOrders(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []) as AdminOrder[]
}

export async function getAdminReportData(supabase: SupabaseClient) {
  const [ordersResult, extrasResult, customersResult] = await Promise.all([
    supabase
      .from('orders')
      .select('total, subtotal, discount, delivery_fee, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('order_item_extras')
      .select('name, quantity, price_at_purchase, order_item:order_item_id(order:order_id(created_at))'),
    supabase.from('profiles').select('id').eq('role', 'cliente'),
  ])

  if (ordersResult.error) throw ordersResult.error
  if (extrasResult.error) throw extrasResult.error
  if (customersResult.error) throw customersResult.error

  return {
    orders: (ordersResult.data || []) as AdminReportOrder[],
    extras: (extrasResult.data || []) as AdminReportExtraSale[],
    totalCustomers: customersResult.data?.length || 0,
  }
}

export async function getAdminCustomers(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('get_admin_customers')

  if (error) throw error
  return (data || []) as AdminCustomer[]
}
