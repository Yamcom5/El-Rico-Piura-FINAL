import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { sanitizeText } from '@/lib/security'
import { getAdminCategories } from '@/lib/v2/admin'

export async function GET() {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const categories = await getAdminCategories(admin.supabase)
  return NextResponse.json({ categories })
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

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const payload = categoryPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { data: category, error } = await admin.supabase
    .from('categories')
    .insert(payload.data)
    .select('id')
    .single()

  if (error || !category) {
    return NextResponse.json({ error: 'No se pudo crear la categoría.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'category.created',
    actorId: admin.user.id,
    entityType: 'category',
    entityId: category.id,
    metadata: payload.data,
  })

  return NextResponse.json({ ok: true })
}
