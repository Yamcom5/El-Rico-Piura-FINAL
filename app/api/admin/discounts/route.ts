import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid, sanitizeText } from '@/lib/security'
import { getAdminDiscountsData } from '@/lib/v2/admin'

export async function GET() {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const data = await getAdminDiscountsData(admin.supabase)
  return NextResponse.json(data)
}

function discountPayload(body: unknown, actorId: string) {
  const input = body as Record<string, unknown>
  const name = sanitizeText(input?.name, 120)
  const type = input?.type === 'fixed_amount' ? 'fixed_amount' : 'percentage'
  const targetType =
    input?.target_type === 'product' ? 'product' : input?.target_type === 'global' ? 'global' : 'category'
  const value = Number(input?.value || 0)
  const categoryId = isValidUuid(input?.category_id) ? input.category_id : null
  const productId = isValidUuid(input?.product_id) ? input.product_id : null
  const startsAt = sanitizeText(input?.starts_at, 10)
  const endsAt = sanitizeText(input?.ends_at, 10)

  if (!name || !Number.isFinite(value) || value <= 0 || (type === 'percentage' && value > 100)) {
    return { error: 'Descuento invalido.' }
  }

  if (targetType === 'category' && !categoryId) return { error: 'Selecciona una categoria.' }
  if (targetType === 'product' && !productId) return { error: 'Selecciona un producto.' }
  if (startsAt && endsAt && startsAt > endsAt) return { error: 'La fecha de inicio no puede ser posterior a la fecha de fin.' }

  return {
    data: {
      name,
      description: sanitizeText(input?.description, 500),
      type,
      value,
      target_type: targetType,
      category_id: targetType === 'category' ? categoryId : null,
      product_id: targetType === 'product' ? productId : null,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
      is_active: typeof input?.is_active === 'boolean' ? input.is_active : true,
      created_by: actorId,
    },
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const payload = discountPayload(await request.json().catch(() => null), admin.user.id)
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { data: discount, error } = await admin.supabase
    .from('discounts')
    .insert(payload.data)
    .select('id')
    .single()

  if (error || !discount) {
    return NextResponse.json({ error: 'No se pudo crear el descuento.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'discount.created',
    actorId: admin.user.id,
    entityType: 'discount',
    entityId: discount.id,
    metadata: payload.data,
  })

  return NextResponse.json({ ok: true })
}
