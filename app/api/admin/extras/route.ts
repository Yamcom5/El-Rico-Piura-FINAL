import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { normalizeSafeImageUrl, sanitizeText } from '@/lib/security'
import { getAdminExtrasData } from '@/lib/v2/admin'

export async function GET() {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const data = await getAdminExtrasData(admin.supabase)
  return NextResponse.json(data)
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

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const payload = extraPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { data: extra, error } = await admin.supabase
    .from('extras')
    .insert(payload.data)
    .select('id')
    .single()

  if (error || !extra) {
    return NextResponse.json({ error: 'No se pudo crear el extra.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'extra.created',
    actorId: admin.user.id,
    entityType: 'extra',
    entityId: extra.id,
    metadata: payload.data,
  })

  return NextResponse.json({ ok: true, id: extra.id })
}
