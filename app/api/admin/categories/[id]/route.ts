import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid, sanitizeText } from '@/lib/security'

interface RouteContext {
  params: Promise<{ id: string }>
}

function categoryPayload(body: unknown) {
  const input = body as Record<string, unknown>
  const name = sanitizeText(input?.name, 120)

  if (!name) {
    return { error: 'El nombre es requerido.' }
  }

  return {
    data: {
      name,
      description: sanitizeText(input?.description, 500),
      is_active: typeof input?.is_active === 'boolean' ? input.is_active : true,
    },
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Categoria invalida.' }, { status: 400 })
  }

  const payload = categoryPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { error } = await admin.supabase.from('categories').update(payload.data).eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo actualizar la categoría.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'category.updated',
    actorId: admin.user.id,
    entityType: 'category',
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
    return NextResponse.json({ error: 'Categoria invalida.' }, { status: 400 })
  }

  const { error } = await admin.supabase.from('categories').delete().eq('id', id)
  if (error) {
    return NextResponse.json({ error: 'No se pudo eliminar la categoría.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'category.deleted',
    actorId: admin.user.id,
    entityType: 'category',
    entityId: id,
  })

  return NextResponse.json({ ok: true })
}
