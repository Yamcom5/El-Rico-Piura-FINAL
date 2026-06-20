import { createClient } from '@/lib/supabase/server'
import { sendOrderEmailForEvent } from '@/lib/order-emails'
import { isValidUuid, sanitizeText } from '@/lib/security'
import { NextRequest, NextResponse } from 'next/server'

interface CheckoutItem {
  productId?: unknown
  quantity?: unknown
  optionsLabel?: unknown
  extras?: unknown
}

const MAX_QUANTITY_PER_ITEM = 99
const MAX_NOTES_LENGTH = 500
const MAX_OPTION_LABEL_LENGTH = 250
const PAYMENT_METHODS = new Set(['cash', 'card', 'transfer', 'culqi'])
const DELIVERY_TYPES = new Set(['delivery', 'pickup'])

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    return jsonError('Debes iniciar sesión.', 401)
  }

  const body = await request.json().catch(() => null)
  const addressId = isValidUuid(body?.addressId) ? body.addressId : ''
  const pickupLocationId = isValidUuid(body?.pickupLocationId) ? body.pickupLocationId : ''
  const deliveryType = typeof body?.deliveryType === 'string' ? body.deliveryType : 'delivery'
  const paymentMethod = typeof body?.paymentMethod === 'string' ? body.paymentMethod : ''
  const notes = sanitizeText(body?.notes, MAX_NOTES_LENGTH)
  const items = Array.isArray(body?.items) ? (body.items as CheckoutItem[]) : []

  if (!DELIVERY_TYPES.has(deliveryType)) {
    return jsonError('Tipo de entrega invalido.', 400)
  }

  if (deliveryType === 'delivery' && !addressId) {
    return jsonError('Selecciona una direccion.', 400)
  }

  if (deliveryType === 'pickup' && !pickupLocationId) {
    return jsonError('Selecciona un local para recojo.', 400)
  }

  if (!PAYMENT_METHODS.has(paymentMethod)) {
    return jsonError('Método de pago inválido.', 400)
  }

  const normalizedItems = items
    .map((item) => ({
      productId: isValidUuid(item.productId) ? item.productId : '',
      quantity: Number(item.quantity),
      optionsLabel: sanitizeText(item.optionsLabel, MAX_OPTION_LABEL_LENGTH),
      extras: Array.isArray(item.extras)
        ? item.extras
            .map((extra) => {
              const input = extra as Record<string, unknown>
              return {
                id: isValidUuid(input.id) ? input.id : '',
                quantity: Number(input.quantity),
              }
            })
            .filter(
              (extra) =>
                extra.id && Number.isInteger(extra.quantity) && extra.quantity > 0 && extra.quantity <= 99,
            )
        : [],
    }))
    .filter((item) => item.productId)

  if (
    normalizedItems.length === 0 ||
    normalizedItems.some(
      (item) =>
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0 ||
        item.quantity > MAX_QUANTITY_PER_ITEM,
    )
  ) {
    return jsonError('El carrito contiene cantidades invalidas.', 400)
  }

  const { data: orderId, error: checkoutError } = await supabase.rpc('create_checkout_order', {
    p_address_id: deliveryType === 'delivery' ? addressId : null,
    p_delivery_type: deliveryType,
    p_payment_method: paymentMethod,
    p_notes: notes,
    p_items: normalizedItems,
    p_pickup_location_id: deliveryType === 'pickup' ? pickupLocationId : null,
  })

  if (checkoutError || !orderId) {
    return jsonError(checkoutError?.message ?? 'No se pudo crear el pedido.', 400)
  }

  await sendOrderEmailForEvent({
    orderId,
    eventType: 'order.created',
  })

  if (paymentMethod === 'culqi') {
    const { data: order } = await supabase.from('orders').select('total').eq('id', orderId).maybeSingle()
    return NextResponse.json({ orderId, total: order?.total ?? null })
  }

  return NextResponse.json({ orderId })
}
