import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/admin'

type OrderEmailEvent =
  | 'order.created'
  | 'order.status.pending'
  | 'order.status.confirmed'
  | 'order.status.preparing'
  | 'order.status.in_transit'
  | 'order.status.delivered'
  | 'order.status.cancelled'

interface OrderEmailInput {
  orderId: string
  eventType: OrderEmailEvent
}

interface OrderRow {
  id: string
  user_id: string
  status: string
  total: number
  subtotal: number | null
  delivery_fee: number | null
  discount: number | null
  created_at: string
  address_id: string | null
}

interface ProfileRow {
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

interface AddressRow {
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
}

interface OrderItemRow {
  id: string
  quantity: number
  price_at_purchase: number
  product?: {
    name: string
  } | null
  extras?: OrderItemExtraRow[]
}

interface OrderItemExtraRow {
  id: string
  order_item_id: string
  name: string
  quantity: number
  price_at_purchase: number
}

const EMAIL_ENABLED = process.env.ORDER_EMAILS_ENABLED === 'true'
const RESTAURANT_NAME = process.env.RESTAURANT_NAME || 'El Rico Piura'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'En preparacion',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

const EVENT_MESSAGES: Record<OrderEmailEvent, { subject: string; intro: string }> = {
  'order.created': {
    subject: 'Recibimos tu pedido',
    intro: 'Hemos recibido tu pedido y lo registramos correctamente.',
  },
  'order.status.pending': {
    subject: 'Tu pedido esta pendiente',
    intro: 'Tu pedido esta pendiente de confirmacion.',
  },
  'order.status.confirmed': {
    subject: 'Tu pedido fue confirmado',
    intro: 'Confirmamos tu pedido. Nuestro equipo ya lo tiene en cola.',
  },
  'order.status.preparing': {
    subject: 'Estamos preparando tu pedido',
    intro: 'Tu pedido ya esta en preparacion.',
  },
  'order.status.in_transit': {
    subject: 'Tu pedido va en camino',
    intro: 'Tu pedido salio y esta en camino.',
  },
  'order.status.delivered': {
    subject: 'Tu pedido fue entregado',
    intro: 'Tu pedido fue marcado como entregado. Gracias por elegirnos.',
  },
  'order.status.cancelled': {
    subject: 'Tu pedido fue cancelado',
    intro: 'Tu pedido fue marcado como cancelado.',
  },
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatCurrency(value: number | null | undefined) {
  return `S/ ${(Number(value) || 0).toFixed(2)}`
}

function getCustomerName(profile: ProfileRow | null, email: string) {
  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
  return name || email
}

function normalizeRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] || null : value || null
}

async function insertEmailEvent({
  order,
  eventType,
  recipientEmail,
  errorMessage,
}: {
  order: OrderRow
  eventType: OrderEmailEvent
  recipientEmail: string | null
  errorMessage?: string | null
}) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('order_email_events')
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      event_type: eventType,
      status: order.status,
      recipient_email: recipientEmail,
      error_message: errorMessage ?? null,
    })
    .select('id')
    .single()

  if (error) {
    if (error.code === '23505') {
      return { duplicate: true, eventId: null }
    }

    console.warn('Order email event was not recorded:', error)
    return { duplicate: false, eventId: null }
  }

  return { duplicate: false, eventId: data.id as string }
}

async function updateEmailEvent(
  eventId: string,
  payload: { resendEmailId?: string | null; errorMessage?: string | null; sentAt?: string | null },
) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('order_email_events')
    .update({
      resend_email_id: payload.resendEmailId ?? null,
      error_message: payload.errorMessage ?? null,
      sent_at: payload.sentAt ?? null,
    })
    .eq('id', eventId)

  if (error) {
    console.warn('Order email event was not updated:', error)
  }
}

async function getOrderBundle(orderId: string) {
  const supabase = createAdminClient()
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .select('id, user_id, status, total, subtotal, delivery_fee, discount, created_at, address_id')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError || !orderData) {
    throw orderError || new Error('Order not found')
  }

  const order = orderData as OrderRow
  const [itemsResult, profileResult, addressResult, authResult] = await Promise.all([
    supabase
      .from('order_items')
      .select('id, quantity, price_at_purchase, product:product_id(name)')
      .eq('order_id', orderId),
    supabase
      .from('profiles')
      .select('first_name, last_name, phone')
      .eq('id', order.user_id)
      .maybeSingle(),
    order.address_id
      ? supabase
          .from('addresses')
          .select('street, number, apartment, district, city, phone')
          .eq('id', order.address_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.auth.admin.getUserById(order.user_id),
  ])

  if (itemsResult.error) throw itemsResult.error
  if (profileResult.error) throw profileResult.error
  if (addressResult.error) throw addressResult.error
  if (authResult.error) throw authResult.error

  const items = ((itemsResult.data || []) as unknown as Array<Omit<OrderItemRow, 'product'> & {
    product?: { name: string } | { name: string }[] | null
  }>).map((item) => ({
    ...item,
    product: normalizeRelation(item.product),
  }))
  const itemIds = items.map((item) => item.id)
  const extrasResult = itemIds.length > 0
    ? await supabase
        .from('order_item_extras')
        .select('id, order_item_id, name, quantity, price_at_purchase')
        .in('order_item_id', itemIds)
    : { data: [], error: null }

  if (extrasResult.error) throw extrasResult.error

  const extrasByItem = new Map<string, OrderItemExtraRow[]>()
  ;((extrasResult.data || []) as OrderItemExtraRow[]).forEach((extra) => {
    const current = extrasByItem.get(extra.order_item_id) || []
    current.push(extra)
    extrasByItem.set(extra.order_item_id, current)
  })

  return {
    order,
    items: items.map((item) => ({ ...item, extras: extrasByItem.get(item.id) || [] })),
    profile: (profileResult.data as ProfileRow | null) || null,
    address: (addressResult.data as AddressRow | null) || null,
    recipientEmail: authResult.data.user?.email || null,
  }
}

function renderOrderEmail({
  eventType,
  order,
  items,
  profile,
  address,
  recipientEmail,
}: {
  eventType: OrderEmailEvent
  order: OrderRow
  items: OrderItemRow[]
  profile: ProfileRow | null
  address: AddressRow | null
  recipientEmail: string
}) {
  const message = EVENT_MESSAGES[eventType]
  const customerName = getCustomerName(profile, recipientEmail)
  const shortOrderId = order.id.slice(0, 8).toUpperCase()
  const rows = items
    .map((item) => {
      const extras = (item.extras || [])
        .map((extra) => `${escapeHtml(extra.name)} x${extra.quantity}`)
        .join(', ')
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #f0e0d0;">
            <strong>${escapeHtml(item.product?.name || 'Producto')}</strong>
            <div style="color:#735445;font-size:13px;">Cantidad: ${item.quantity}${extras ? ` · Extras: ${extras}` : ''}</div>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #f0e0d0;text-align:right;">
            ${formatCurrency(item.quantity * item.price_at_purchase)}
          </td>
        </tr>
      `
    })
    .join('')

  const addressText = address
    ? `${address.street} ${address.number}${address.apartment ? `, Apt. ${address.apartment}` : ''}, ${address.district}, ${address.city}`
    : 'Recojo en tienda o entrega sin direccion registrada'

  const html = `
    <div style="background:#fff8ed;padding:24px;font-family:Arial,sans-serif;color:#25130f;">
      <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #ead2bb;border-radius:16px;overflow:hidden;">
        <div style="background:#d91e18;color:#ffffff;padding:22px 26px;">
          <h1 style="margin:0;font-size:24px;">${escapeHtml(RESTAURANT_NAME)}</h1>
          <p style="margin:8px 0 0;font-size:15px;">Pedido #${shortOrderId}</p>
        </div>
        <div style="padding:26px;">
          <p style="margin:0 0 8px;font-size:16px;">Hola ${escapeHtml(customerName)},</p>
          <h2 style="margin:0 0 14px;font-size:22px;">${escapeHtml(message.subject)}</h2>
          <p style="margin:0 0 18px;color:#5f463a;line-height:1.5;">${escapeHtml(message.intro)}</p>
          <div style="background:#fff8ed;border-radius:12px;padding:14px 16px;margin-bottom:18px;">
            <strong>Estado actual:</strong> ${escapeHtml(STATUS_LABELS[order.status] || order.status)}
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tbody>${rows}</tbody>
          </table>
          <div style="margin-top:18px;border-top:2px solid #ead2bb;padding-top:14px;">
            <p style="margin:4px 0;display:flex;justify-content:space-between;"><span>Subtotal</span><strong>${formatCurrency(order.subtotal)}</strong></p>
            <p style="margin:4px 0;display:flex;justify-content:space-between;"><span>Envio</span><strong>${formatCurrency(order.delivery_fee)}</strong></p>
            <p style="margin:4px 0;display:flex;justify-content:space-between;"><span>Descuento</span><strong>${formatCurrency(order.discount)}</strong></p>
            <p style="margin:12px 0 0;font-size:20px;display:flex;justify-content:space-between;"><span>Total</span><strong>${formatCurrency(order.total)}</strong></p>
          </div>
          <div style="margin-top:18px;color:#5f463a;font-size:14px;line-height:1.5;">
            <strong>Entrega:</strong> ${escapeHtml(addressText)}
          </div>
        </div>
      </div>
    </div>
  `

  const text = [
    `${RESTAURANT_NAME} - Pedido #${shortOrderId}`,
    '',
    `Hola ${customerName},`,
    message.subject,
    message.intro,
    `Estado actual: ${STATUS_LABELS[order.status] || order.status}`,
    '',
    ...items.map((item) => `- ${item.product?.name || 'Producto'} x${item.quantity}: ${formatCurrency(item.quantity * item.price_at_purchase)}`),
    '',
    `Total: ${formatCurrency(order.total)}`,
    `Entrega: ${addressText}`,
  ].join('\n')

  return {
    subject: `${message.subject} - Pedido #${shortOrderId}`,
    html,
    text,
  }
}

export async function sendOrderEmailForEvent({ orderId, eventType }: OrderEmailInput) {
  if (!EMAIL_ENABLED) return { ok: false, skipped: 'disabled' }

  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL

  if (!apiKey || !from) {
    console.warn('Order email skipped: missing Resend configuration.')
    return { ok: false, skipped: 'missing_config' }
  }

  try {
    const bundle = await getOrderBundle(orderId)
    const { order, recipientEmail } = bundle

    if (!recipientEmail) {
      await insertEmailEvent({
        order,
        eventType,
        recipientEmail: null,
        errorMessage: 'missing_recipient_email',
      })
      return { ok: false, skipped: 'missing_recipient_email' }
    }

    const event = await insertEmailEvent({ order, eventType, recipientEmail })
    if (event.duplicate) return { ok: false, skipped: 'duplicate' }

    const email = renderOrderEmail({
      eventType,
      order,
      items: bundle.items,
      profile: bundle.profile,
      address: bundle.address,
      recipientEmail,
    })
    const resend = new Resend(apiKey)
    const { data, error } = await resend.emails.send({
      from,
      to: recipientEmail,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })

    if (error) {
      if (event.eventId) {
        await updateEmailEvent(event.eventId, { errorMessage: error.message })
      }
      console.warn('Order email was not sent:', error)
      return { ok: false, error }
    }

    if (event.eventId) {
      await updateEmailEvent(event.eventId, {
        resendEmailId: data?.id || null,
        sentAt: new Date().toISOString(),
      })
    }

    return { ok: true, id: data?.id }
  } catch (error) {
    console.warn('Order email flow failed:', error)
    return { ok: false, error }
  }
}
