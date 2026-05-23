import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid } from '@/lib/security'

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const body = await request.json().catch(() => null)
  const productId = isValidUuid(body?.product_id) ? body.product_id : ''
  const extraId = isValidUuid(body?.extra_id) ? body.extra_id : ''
  const maxQuantity = Number(body?.max_quantity || 3)

  if (!productId || !extraId || !Number.isInteger(maxQuantity) || maxQuantity < 1 || maxQuantity > 99) {
    return NextResponse.json({ error: 'Relacion de extra invalida.' }, { status: 400 })
  }

  const { error } = await admin.supabase.from('product_extras').upsert(
    {
      product_id: productId,
      extra_id: extraId,
      max_quantity: maxQuantity,
      is_required: false,
    },
    { onConflict: 'product_id,extra_id' },
  )

  if (error) {
    return NextResponse.json({ error: 'No se pudo asignar el extra.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'product_extra.upserted',
    actorId: admin.user.id,
    entityType: 'product',
    entityId: productId,
    metadata: {
      extra_id: extraId,
      max_quantity: maxQuantity,
    },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { searchParams } = request.nextUrl
  const productId = searchParams.get('productId')
  const extraId = searchParams.get('extraId')

  if (!isValidUuid(productId) || !isValidUuid(extraId)) {
    return NextResponse.json({ error: 'Relacion de extra invalida.' }, { status: 400 })
  }

  const { error } = await admin.supabase
    .from('product_extras')
    .delete()
    .eq('product_id', productId)
    .eq('extra_id', extraId)

  if (error) {
    return NextResponse.json({ error: 'No se pudo quitar el extra.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'product_extra.deleted',
    actorId: admin.user.id,
    entityType: 'product',
    entityId: productId,
    metadata: {
      extra_id: extraId,
    },
  })

  return NextResponse.json({ ok: true })
}
