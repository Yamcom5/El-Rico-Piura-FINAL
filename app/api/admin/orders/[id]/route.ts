import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { sendOrderEmailForEvent } from '@/lib/order-emails'
import { createUserNotification, recordAuditEvent } from '@/lib/order-events'
import { isValidUuid } from '@/lib/security'

interface RouteContext {
  params: Promise<{ id: string }>
}

const ORDER_STATUSES = new Set([
  'pending',
  'confirmed',
  'preparing',
  'in_transit',
  'delivered',
  'cancelled',
])

export async function PUT(request: NextRequest, context: RouteContext) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Pedido invalido.' }, { status: 400 })
  }

  const body = await request.json().catch(() => null)
  const status = typeof body?.status === 'string' ? body.status : ''

  if (!ORDER_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Estado de pedido invalido.' }, { status: 400 })
  }

  const { data: currentOrder, error: currentOrderError } = await admin.supabase
    .from('orders')
    .select('id, user_id, status')
    .eq('id', id)
    .maybeSingle()

  if (currentOrderError || !currentOrder) {
    return NextResponse.json({ error: 'Pedido no encontrado.' }, { status: 404 })
  }

  const { error } = await admin.supabase
    .from('orders')
    .update({ status })
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: 'No se pudo actualizar el pedido.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'order.status_changed',
    actorId: admin.user.id,
    entityType: 'order',
    entityId: id,
    metadata: {
      previous_status: currentOrder.status,
      next_status: status,
      user_id: currentOrder.user_id,
    },
  })

  if (currentOrder.status !== status) {
    await createUserNotification(admin.supabase, {
      userId: currentOrder.user_id,
      title: 'Tu pedido cambio de estado',
      message: `Tu pedido ahora esta en estado: ${status}.`,
      entityType: 'order',
      entityId: id,
    })

    await sendOrderEmailForEvent({
      orderId: id,
      eventType: `order.status.${status}` as
        | 'order.status.pending'
        | 'order.status.confirmed'
        | 'order.status.preparing'
        | 'order.status.in_transit'
        | 'order.status.delivered'
        | 'order.status.cancelled',
    })
  }

  return NextResponse.json({ ok: true })
}
