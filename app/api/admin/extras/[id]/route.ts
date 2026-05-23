import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid, normalizeSafeImageUrl, sanitizeText } from '@/lib/security'

interface RouteContext {
  params: Promise<{ id: string }>
}

function extraPayload(body: unknown) {
  const input = body as Record<string, unknown>
  const name = sanitizeText(input?.name, 120)
  const price = Number(input?.price || 0)
  const rawImageUrl = sanitizeText(input?.image_url, 2048)
  const imageUrl = normalizeSafeImageUrl(rawImageUrl)

  if (!name || !Number.isFinite(price) || price < 0) {
    return { error: 'Extra invalido.' }
  }

  if (rawImageUrl && !imageUrl) {
    return { error: 'URL de imagen invalida. Usa HTTPS.' }
  }

  return {
    data: {
      name,
      description: sanitizeText(input?.description, 500),
      price,
      image_url: imageUrl || null,
      is_active: typeof input?.is_active === 'boolean' ? input.is_active : true,
      order_index: Number.isInteger(Number(input?.order_index)) ? Number(input?.order_index) : 0,
    },
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Extra invalido.' }, { status: 400 })
  }

  const payload = extraPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { error } = await admin.supabase.from('extras').update(payload.data).eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo actualizar el extra.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'extra.updated',
    actorId: admin.user.id,
    entityType: 'extra',
    entityId: id,
    metadata: payload.data,
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Extra invalido.' }, { status: 400 })
  }

  const { error } = await admin.supabase.from('extras').delete().eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo eliminar el extra.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'extra.deleted',
    actorId: admin.user.id,
    entityType: 'extra',
    entityId: id,
  })

  return NextResponse.json({ ok: true })
}
