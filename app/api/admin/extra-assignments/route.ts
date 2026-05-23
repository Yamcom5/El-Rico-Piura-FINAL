import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { recordAuditEvent } from '@/lib/order-events'
import { isValidUuid } from '@/lib/security'

interface AssignmentInput {
  id?: unknown
  max_quantity?: unknown
}

function normalizeAssignments(value: unknown) {
  if (!Array.isArray(value)) return []

  return value
    .map((item: AssignmentInput) => {
      const id = typeof item?.id === 'string' && isValidUuid(item.id) ? item.id : ''
      const maxQuantity = Number(item?.max_quantity || 3)

      if (!id || !Number.isInteger(maxQuantity) || maxQuantity < 1 || maxQuantity > 99) {
        return null
      }

      return { id, max_quantity: maxQuantity }
    })
    .filter(Boolean) as Array<{ id: string; max_quantity: number }>
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if ('error' in admin) return admin.error

  const body = await request.json().catch(() => null)
  const extraId = isValidUuid(body?.extra_id) ? body.extra_id : ''
  const categories = normalizeAssignments(body?.categories)
  const products = normalizeAssignments(body?.products)

  if (!extraId) {
    return NextResponse.json({ error: 'Extra invalido.' }, { status: 400 })
  }

  const [categoryDelete, productDelete] = await Promise.all([
    admin.supabase.from('category_extras').delete().eq('extra_id', extraId),
    admin.supabase.from('product_extras').delete().eq('extra_id', extraId),
  ])

  if (categoryDelete.error || productDelete.error) {
    return NextResponse.json({ error: 'No se pudieron limpiar las asignaciones.' }, { status: 500 })
  }

  if (categories.length > 0) {
    const { error } = await admin.supabase.from('category_extras').insert(
      categories.map((category) => ({
        category_id: category.id,
        extra_id: extraId,
        max_quantity: category.max_quantity,
        is_required: false,
      })),
    )

    if (error) {
      return NextResponse.json({ error: 'No se pudieron asignar categorias.' }, { status: 500 })
    }
  }

  if (products.length > 0) {
    const { error } = await admin.supabase.from('product_extras').insert(
      products.map((product) => ({
        product_id: product.id,
        extra_id: extraId,
        max_quantity: product.max_quantity,
        is_required: false,
      })),
    )

    if (error) {
      return NextResponse.json({ error: 'No se pudieron asignar productos.' }, { status: 500 })
    }
  }

  await recordAuditEvent(admin.supabase, {
    action: 'extra.assignments.updated',
    actorId: admin.user.id,
    entityType: 'extra',
    entityId: extraId,
    metadata: {
      categories,
      products,
    },
  })

  return NextResponse.json({ ok: true })
}
