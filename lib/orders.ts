import type { SupabaseClient } from '@supabase/supabase-js'

export interface CustomerOrder {
  id: string
  status: string
  total: number
  created_at: string
  estimated_delivery_time?: string | null
}

export interface CustomerOrderDetail {
  id: string
  status: string
  total: number
  subtotal: number | null
  delivery_fee: number | null
  discount: number | null
  created_at: string
  estimated_delivery_time?: string | null
  notes?: string | null
  address_id: string | null
}

export interface CustomerOrderItem {
  id: string
  product_id: string
  quantity: number
  price_at_purchase: number
  product?: {
    name: string
  } | null
  extras?: CustomerOrderItemExtra[]
}

export interface CustomerOrderItemExtra {
  id: string
  order_item_id: string
  name: string
  quantity: number
  price_at_purchase: number
}

export interface CustomerPayment {
  id: string
  method: string
  status: string
  amount: number
}

export interface CustomerOrderAddress {
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
}

export async function getCustomerOrders(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []) as CustomerOrder[]
}

export async function getCustomerOrderBundle(
  supabase: SupabaseClient,
  orderId: string,
  userId: string,
) {
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('user_id', userId)
    .single()

  if (orderError) throw orderError

  const order = orderData as CustomerOrderDetail
  const [itemsResult, paymentsResult, addressResult] = await Promise.all([
    supabase
      .from('order_items')
      .select('*, product:product_id(name)')
      .eq('order_id', orderId),
    supabase
      .from('payments')
      .select('id, method, status, amount')
      .eq('order_id', orderId),
    order.address_id
      ? supabase
          .from('addresses')
          .select('*')
          .eq('id', order.address_id)
          .eq('user_id', userId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ])

  if (itemsResult.error) throw itemsResult.error
  if (paymentsResult.error) throw paymentsResult.error
  if (addressResult.error) throw addressResult.error

  const items = (itemsResult.data || []) as CustomerOrderItem[]
  const itemIds = items.map((item) => item.id)
  const extras = itemIds.length > 0
    ? await supabase
        .from('order_item_extras')
        .select('id, order_item_id, name, quantity, price_at_purchase')
        .in('order_item_id', itemIds)
    : { data: [], error: null }

  if (extras.error) throw extras.error

  const extrasByItem = new Map<string, CustomerOrderItemExtra[]>()
  ;((extras.data || []) as CustomerOrderItemExtra[]).forEach((extra) => {
    const current = extrasByItem.get(extra.order_item_id) || []
    current.push(extra)
    extrasByItem.set(extra.order_item_id, current)
  })

  return {
    order,
    items: items.map((item) => ({ ...item, extras: extrasByItem.get(item.id) || [] })),
    payments: (paymentsResult.data || []) as CustomerPayment[],
    address: (addressResult.data as CustomerOrderAddress | null) || null,
  }
}
