import type { SupabaseClient } from '@supabase/supabase-js'

export interface CustomerOrderV2 {
  id: string
  status: string
  total: number
  created_at: string
  estimated_delivery_time?: string | null
}

export interface CustomerOrderDetailV2 {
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
  pickup_location_id: string | null
}

export interface CustomerOrderItemExtraV2 {
  id: string
  order_item_id: string
  name: string
  quantity: number
  price_at_purchase: number
}

export interface CustomerOrderItemV2 {
  id: string
  product_id: string
  quantity: number
  price_at_purchase: number
  product?: { name: string } | null
  extras: CustomerOrderItemExtraV2[]
}

export interface CustomerPaymentV2 {
  id: string
  method: string
  status: string
  amount: number
}

export interface CustomerOrderAddressV2 {
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
}

export interface CustomerOrderPickupLocationV2 {
  id: string
  name: string
  address: string
  district: string
  city: string
  phone: string | null
  opening_hours: string | null
}

export async function getCustomerOrdersV2(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []) as CustomerOrderV2[]
}

/** Returns null (instead of throwing) when the order doesn't exist or isn't owned by userId. */
export async function getCustomerOrderBundleV2(supabase: SupabaseClient, orderId: string, userId: string) {
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle()

  if (orderError) throw orderError
  if (!orderData) return null

  const order = orderData as CustomerOrderDetailV2

  const [itemsResult, paymentsResult, addressResult, pickupLocationResult] = await Promise.all([
    supabase.from('order_items').select('*, product:product_id(name)').eq('order_id', orderId),
    supabase.from('payments').select('id, method, status, amount').eq('order_id', orderId),
    order.address_id
      ? supabase.from('addresses').select('*').eq('id', order.address_id).eq('user_id', userId).maybeSingle()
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
  if (addressResult.error) throw addressResult.error
  if (pickupLocationResult.error) throw pickupLocationResult.error

  const items = (itemsResult.data || []) as Array<Omit<CustomerOrderItemV2, 'extras'>>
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
    address: (addressResult.data as CustomerOrderAddressV2 | null) || null,
    pickupLocation: (pickupLocationResult.data as CustomerOrderPickupLocationV2 | null) || null,
  }
}
