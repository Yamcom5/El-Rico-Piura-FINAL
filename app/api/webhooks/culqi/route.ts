import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { recordAuditEvent } from '@/lib/order-events'
import { getCulqiCharge } from '@/lib/payments/culqi-client'

// Culqi's webhook payload isn't cryptographically signed (no documented HMAC/signature header), so
// this handler never trusts the body's claimed status. It only uses it to find a charge id, then
// re-fetches the charge directly from Culqi's API with our secret key and acts on THAT response.
function extractChargeId(body: unknown): string {
  const input = body as Record<string, unknown>
  const data = input?.data as Record<string, unknown> | undefined
  const candidate = data?.id ?? input?.id ?? input?.object_id
  return typeof candidate === 'string' ? candidate : ''
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const chargeId = extractChargeId(body)

  if (!chargeId) {
    // Nothing we can verify — acknowledge so Culqi doesn't retry forever on a shape we can't read.
    return NextResponse.json({ ok: true })
  }

  let charge
  try {
    charge = await getCulqiCharge(chargeId)
  } catch (error) {
    console.error('[culqi webhook] no se pudo re-consultar el cargo:', error)
    // Transient failure (network/config) — return non-200 so Culqi retries later.
    return NextResponse.json({ error: 'No se pudo verificar el cargo.' }, { status: 502 })
  }

  if (!charge.chargeId) {
    // Culqi has no record of this charge id — nothing to update, acknowledge anyway.
    return NextResponse.json({ ok: true })
  }

  const supabase = createAdminClient()
  const { data: payment, error: paymentError } = await supabase
    .from('payments')
    .select('id, status, order_id')
    .eq('provider', 'culqi')
    .eq('provider_reference', charge.chargeId)
    .maybeSingle()

  if (paymentError) {
    console.error('[culqi webhook] error buscando el pago:', paymentError)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }

  // No matching row yet — likely the synchronous charge route hasn't written provider_reference
  // yet (race condition). Acknowledge; the sync path will set the real status moments later.
  if (!payment) {
    return NextResponse.json({ ok: true })
  }

  const verifiedStatus = charge.ok ? 'paid' : 'failed'
  if (payment.status === verifiedStatus) {
    return NextResponse.json({ ok: true })
  }
  // Never downgrade an already-paid payment from a re-delivered/older event.
  if (payment.status === 'paid') {
    return NextResponse.json({ ok: true })
  }

  const { error: updateError } = await supabase
    .from('payments')
    .update({ status: verifiedStatus })
    .eq('id', payment.id)

  if (updateError) {
    console.error('[culqi webhook] no se pudo actualizar payments:', updateError)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }

  await recordAuditEvent(supabase, {
    action: charge.ok ? 'payment.succeeded' : 'payment.failed',
    entityType: 'order',
    entityId: payment.order_id,
    metadata: { provider: 'culqi', chargeId: charge.chargeId, source: 'webhook' },
  })

  return NextResponse.json({ ok: true })
}
