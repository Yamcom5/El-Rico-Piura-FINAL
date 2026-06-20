import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid, sanitizeText } from '@/lib/security'

interface RouteContext {
  params: Promise<{ id: string }>
}

function pickupLocationPayload(body: unknown) {
  const input = body as Record<string, unknown>
  const name = sanitizeText(input?.name, 120)
  const address = sanitizeText(input?.address, 250)
  const district = sanitizeText(input?.district, 100)
  const city = sanitizeText(input?.city, 100)

  if (!name || !address || !district || !city) {
    return { error: 'Nombre, dirección, distrito y ciudad son requeridos.' }
  }

  const latitude = typeof input?.latitude === 'number' ? input.latitude : null
  const longitude = typeof input?.longitude === 'number' ? input.longitude : null
  const sortOrder = Number.isInteger(input?.sort_order) ? Number(input.sort_order) : 0

  return {
    data: {
      name,
      address,
      district,
      city,
      latitude,
      longitude,
      phone: sanitizeText(input?.phone, 30) || null,
      opening_hours: sanitizeText(input?.opening_hours, 200) || null,
      is_active: typeof input?.is_active === 'boolean' ? input.is_active : true,
      sort_order: sortOrder,
    },
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Local invalido.' }, { status: 400 })
  }

  const payload = pickupLocationPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { error } = await admin.supabase.from('pickup_locations').update(payload.data).eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo actualizar el local.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'pickup_location.updated',
    actorId: admin.user.id,
    entityType: 'pickup_location',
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
    return NextResponse.json({ error: 'Local invalido.' }, { status: 400 })
  }

  const { error } = await admin.supabase.from('pickup_locations').delete().eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo eliminar el local.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'pickup_location.deleted',
    actorId: admin.user.id,
    entityType: 'pickup_location',
    entityId: id,
  })

  return NextResponse.json({ ok: true })
}
