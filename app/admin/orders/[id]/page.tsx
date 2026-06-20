import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Clock, CreditCard, MapPin, Package, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getAdminOrderBundle } from '@/lib/v2/admin'
import { OrderStatusBadge } from '@/components/v2/order-status-badge'
import { OrderTracker } from '@/components/v2/order-tracker'
import { OrderStatusForm } from '@/components/v2/admin/order-status-form'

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

export default async function V2AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const bundle = await getAdminOrderBundle(supabase, id)
  if (!bundle) notFound()

  const { order, items, payments, profile, address, pickupLocation } = bundle
  const subtotal = order.subtotal ?? 0
  const deliveryFee = order.delivery_fee ?? 0
  const discount = order.discount ?? 0
  const customerName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ')

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-deep)]">
        <ArrowLeft className="h-4 w-4" />
        Órdenes
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6">
        <div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <span className="text-sm text-[var(--muted)]">{new Date(order.created_at).toLocaleString('es-PE')}</span>
          </div>
          <h1 className="mt-2 font-mono text-3xl sm:text-4xl">#{order.id.slice(0, 8).toUpperCase()}</h1>
        </div>
        <div className="rounded-[var(--radius-v2)] bg-[var(--brand-deep)] px-5 py-3 text-white">
          <p className="text-xs font-bold uppercase tracking-wide text-white/70">Total</p>
          <p className="text-2xl font-bold">S/ {order.total.toFixed(2)}</p>
        </div>
      </div>

      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <OrderTracker status={order.status} />
      </div>

      {order.estimated_delivery_time && (
        <div className="flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--status-pending)]/10 p-4 text-sm">
          <Clock className="h-4 w-4 shrink-0 text-[var(--status-pending)]" />
          <span className="text-[var(--ink)]">
            Entrega estimada: <strong>{new Date(order.estimated_delivery_time).toLocaleString('es-PE')}</strong>
          </span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              <Package className="h-4 w-4 text-[var(--brand)]" />
              Productos
            </h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] p-4">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-bold text-[var(--ink)]">{item.product?.name ?? 'Producto'}</p>
                      <p className="text-sm text-[var(--muted)]">
                        {item.quantity} × S/ {item.price_at_purchase.toFixed(2)}
                      </p>
                    </div>
                    <span className="font-bold text-[var(--brand-ink)]">
                      S/ {(item.price_at_purchase * item.quantity).toFixed(2)}
                    </span>
                  </div>
                  {item.extras.length > 0 && (
                    <div className="mt-3 space-y-1 border-t border-[var(--border-c)] pt-3">
                      {item.extras.map((extra) => (
                        <div key={extra.id} className="flex justify-between text-sm text-[var(--muted)]">
                          <span>
                            {extra.name} ×{extra.quantity}
                          </span>
                          <span className="font-bold text-[var(--ink)]">
                            S/ {(extra.price_at_purchase * extra.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {order.notes && (
            <section className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
              <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
                Notas del cliente
              </h2>
              <p className="text-sm text-[var(--muted)]">{order.notes}</p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <OrderStatusForm orderId={order.id} currentStatus={order.status} />

          <section className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              <User className="h-4 w-4 text-[var(--brand)]" />
              Cliente
            </h2>
            <p className="font-bold text-[var(--ink)]">{customerName || 'Cliente sin nombre'}</p>
            <p className="break-all font-mono text-xs text-[var(--muted)]">{order.user_id}</p>
            <p className="text-sm text-[var(--muted)]">{profile?.phone || 'Sin teléfono'}</p>
          </section>

          <section className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              <MapPin className="h-4 w-4 text-[var(--brand)]" />
              Entrega
            </h2>
            {address ? (
              <div className="text-sm">
                <p className="font-bold text-[var(--ink)]">
                  {address.street} {address.number}
                  {address.apartment ? `, Apt. ${address.apartment}` : ''}
                </p>
                <p className="text-[var(--muted)]">
                  {address.district}, {address.city}
                </p>
                <p className="text-[var(--muted)]">Tel: {address.phone}</p>
              </div>
            ) : pickupLocation ? (
              <div className="text-sm">
                <p className="font-bold text-[var(--ink)]">{pickupLocation.name}</p>
                <p className="text-[var(--muted)]">
                  {pickupLocation.address}, {pickupLocation.district}
                </p>
                {pickupLocation.opening_hours && <p className="text-[var(--muted)]">{pickupLocation.opening_hours}</p>}
                {pickupLocation.phone && <p className="text-[var(--muted)]">Tel: {pickupLocation.phone}</p>}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">Recojo en tienda o dirección no registrada.</p>
            )}
          </section>

          <section className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              <CreditCard className="h-4 w-4 text-[var(--brand)]" />
              Pago y resumen
            </h2>
            {payments.length > 0 ? (
              <div className="mb-4 space-y-3">
                {payments.map((payment) => (
                  <div key={payment.id} className="text-sm">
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
            ) : (
              <p className="mb-4 text-sm text-[var(--muted)]">Sin pagos registrados.</p>
            )}

            <div className="space-y-2 border-t border-[var(--border-c)] pt-4 text-sm">
              <div className="flex justify-between text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-bold text-[var(--ink)]">S/ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>Envío</span>
                <span className="font-bold text-[var(--ink)]">S/ {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>Descuento</span>
                <span className="font-bold text-[var(--ink)]">S/ {discount.toFixed(2)}</span>
              </div>
              <div className="flex items-end justify-between border-t border-[var(--border-c)] pt-3">
                <span className="font-bold text-[var(--ink)]">Total</span>
                <span className="text-xl font-bold text-[var(--brand-ink)]">S/ {order.total.toFixed(2)}</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
