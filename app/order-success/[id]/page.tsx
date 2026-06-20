import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { CheckCircle2, Clock, CreditCard, MapPin, Store } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getCustomerOrderBundleV2 } from '@/lib/v2/orders'
import { OrderTracker } from '@/components/v2/order-tracker'
import { Button } from '@/components/v2/ui/button'

// Auth-gated via redirect() — force-dynamic so the browser back button can't replay a stale
// cached render from before/after login (Next.js Router Cache would otherwise serve it).
export const dynamic = 'force-dynamic'

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
  culqi: 'Pago online (Culqi)',
}
const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  processing: 'En proceso',
  paid: 'Pagado',
  failed: 'Fallido',
  cancelled: 'Cancelado',
}

export default async function V2OrderSuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirectTo=/order-success/${id}`)

  const bundle = await getCustomerOrderBundleV2(supabase, id, user.id)
  if (!bundle) notFound()

  const { order, items, payments, address, pickupLocation } = bundle
  const subtotal = order.subtotal ?? 0
  const deliveryFee = order.delivery_fee ?? 0
  const discount = order.discount ?? 0

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--status-delivered)]/10 text-[var(--status-delivered)]">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <p className="font-display mt-6 text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">
        Pedido confirmado
      </p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Tu pedido ya está en cocina</h1>
      <p className="mt-2 text-[var(--muted)]">
        Pedido #{order.id.slice(0, 8).toUpperCase()} · {new Date(order.created_at).toLocaleString('es-PE')}
      </p>

      <div className="mt-8 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <OrderTracker status={order.status} />
      </div>

      {order.estimated_delivery_time && (
        <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--status-pending)]/10 p-4 text-sm">
          <Clock className="h-4 w-4 shrink-0 text-[var(--status-pending)]" />
          <span className="text-[var(--ink)]">
            Entrega estimada: <strong>{new Date(order.estimated_delivery_time).toLocaleString('es-PE')}</strong>
          </span>
        </div>
      )}

      <div className="mt-6 space-y-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-1 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">Productos</h2>
        {items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span className="text-[var(--ink)]">
              {item.product?.name ?? 'Producto'} ×{item.quantity}
            </span>
            <span className="font-bold text-[var(--brand-ink)]">
              S/ {(item.price_at_purchase * item.quantity).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
          <MapPin className="h-4 w-4 text-[var(--brand)]" />
          Entrega
        </h2>
        {address ? (
          <div className="text-sm">
            <p className="font-bold text-[var(--ink)]">
              {address.street} {address.number}
              {address.apartment && `, Apt. ${address.apartment}`}
            </p>
            <p className="text-[var(--muted)]">
              {address.district}, {address.city}
            </p>
            <p className="text-[var(--muted)]">Tel: {address.phone}</p>
          </div>
        ) : pickupLocation ? (
          <div className="text-sm">
            <p className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <Store className="h-4 w-4 text-[var(--brand)]" />
              {pickupLocation.name}
            </p>
            <p className="text-[var(--muted)]">
              {pickupLocation.address}, {pickupLocation.district}
            </p>
            {pickupLocation.opening_hours && <p className="text-[var(--muted)]">{pickupLocation.opening_hours}</p>}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Store className="h-4 w-4" />
            Recojo en tienda o entrega sin dirección registrada.
          </div>
        )}
      </div>

      <div className="mt-6 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
          <CreditCard className="h-4 w-4 text-[var(--brand)]" />
          Pago y resumen
        </h2>
        {payments.length > 0 && (
          <div className="mb-4 space-y-2 border-b border-[var(--border-c)] pb-4 text-sm">
            {payments.map((payment) => (
              <div key={payment.id} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Método</span>
                  <span className="font-bold text-[var(--ink)]">
                    {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Estado</span>
                  <span className="font-bold text-[var(--ink)]">
                    {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[var(--muted)]">
            <span>Subtotal</span>
            <span className="font-bold text-[var(--ink)]">S/ {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-[var(--muted)]">
            <span>Envío</span>
            <span className="font-bold text-[var(--ink)]">S/ {deliveryFee.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-[var(--status-delivered)]">
              <span>Descuento</span>
              <span className="font-bold">- S/ {discount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex items-end justify-between border-t border-[var(--border-c)] pt-3 text-base">
            <span className="font-bold text-[var(--ink)]">Total</span>
            <span className="text-xl font-bold text-[var(--brand-ink)]">S/ {order.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button asChild size="lg" className="flex-1">
          <Link href={`/order-details/${order.id}`}>Ver seguimiento</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="flex-1">
          <Link href="/menu">Seguir comprando</Link>
        </Button>
      </div>
    </main>
  )
}
