import { createClient } from '@/lib/supabase/server'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidEmail, isValidUuid, sanitizeEmail } from '@/lib/security'
import { createCulqiCharge } from '@/lib/payments/culqi-client'
import { NextRequest, NextResponse } from 'next/server'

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
  const orderId = isValidUuid(body?.orderId) ? body.orderId : ''
  const sourceId = typeof body?.sourceId === 'string' ? body.sourceId.trim() : ''
  const email = isValidEmail(body?.email) ? sanitizeEmail(body.email) : user.email ?? ''

  if (!orderId || !sourceId || !email) {
    return jsonError('Datos de pago incompletos.', 400)
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id, total')
    .eq('id', orderId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (orderError || !order) {
    return jsonError('Orden invalida.', 404)
  }

  const { data: payment, error: paymentError } = await supabase
    .from('payments')
    .select('id, status')
    .eq('order_id', orderId)
    .maybeSingle()

  if (paymentError || !payment) {
    return jsonError('No se encontro el pago de esta orden.', 404)
  }

  // Anti doble-cobro: solo se puede cobrar mientras el pago está en processing.
  if (payment.status !== 'processing') {
    return jsonError('Esta orden ya no admite un nuevo intento de cobro.', 409)
  }

  const restaurantName = process.env.RESTAURANT_NAME ?? 'El Rico Piura'
  const amount = Math.round(Number(order.total) * 100)

  let charge
  try {
    charge = await createCulqiCharge({
      amount,
      currencyCode: 'PEN',
      email,
      sourceId,
      description: `Pedido ${restaurantName} #${orderId.slice(0, 8).toUpperCase()}`,
    })
  } catch (error) {
    console.error('[culqi] error al crear el cargo:', error)
    return jsonError('No se pudo procesar el pago. Intenta nuevamente.', 500)
  }

  const newStatus = charge.ok ? 'paid' : 'failed'

  const { error: updateError } = await supabase
    .from('payments')
    .update({ status: newStatus, provider: 'culqi', provider_reference: charge.chargeId })
    .eq('id', payment.id)

  if (updateError) {
    console.error('[culqi] no se pudo actualizar payments:', updateError)
    return jsonError('No se pudo registrar el resultado del pago.', 500)
  }

  await recordAuditEvent(supabase, {
    action: charge.ok ? 'payment.succeeded' : 'payment.failed',
    actorId: user.id,
    entityType: 'order',
    entityId: orderId,
    metadata: { provider: 'culqi', chargeId: charge.chargeId, message: charge.message },
  })

  if (!charge.ok) {
    return jsonError(charge.message ?? 'El pago fue rechazado por el banco.', 402)
  }

  return NextResponse.json({ status: 'paid' })
}
