import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid, normalizeSafeImageUrl, sanitizeText } from '@/lib/security'

function productPayload(body: unknown) {
  const input = body as Record<string, unknown>
  const name = sanitizeText(input?.name, 120)
  const categoryId = isValidUuid(input?.category_id) ? input.category_id : ''
  const price = Number(input?.price)
  const rawImageUrl = sanitizeText(input?.image_url, 2048)
  const imageUrl = normalizeSafeImageUrl(rawImageUrl)

  if (!name || !categoryId || !Number.isFinite(price) || price < 0) {
    return { error: 'Producto invalido.' }
  }

  if (rawImageUrl && !imageUrl) {
    return { error: 'URL de imagen invalida. Usa HTTPS.' }
  }

  return {
    data: {
      name,
      price,
      category_id: categoryId,
      description: sanitizeText(input?.description, 1000),
      image_url: imageUrl || null,
      is_available: typeof input?.is_available === 'boolean' ? input.is_available : true,
    },
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const payload = productPayload(await request.json().catch(() => null))
  if ('error' in payload) {
    return NextResponse.json({ error: payload.error }, { status: 400 })
  }

  const { data: product, error } = await admin.supabase
    .from('products')
    .insert(payload.data)
    .select('id')
    .single()

  if (error || !product) {
    return NextResponse.json({ error: 'No se pudo crear el producto.' }, { status: 500 })
  }

  await recordAuditEvent(admin.supabase, {
    action: 'product.created',
    actorId: admin.user.id,
    entityType: 'product',
    entityId: product.id,
    metadata: payload.data,
  })

  return NextResponse.json({ ok: true, id: product.id })
}
