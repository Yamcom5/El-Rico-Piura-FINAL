'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CreditCard, Loader2, MapPin, Plus, Store, Truck } from 'lucide-react'
import { useCartV2 } from '@/lib/v2/cart-context'
import { useUserV2 } from '@/lib/v2/use-user'
import { getCustomerAddressesV2, type CustomerAddressV2 } from '@/lib/v2/addresses'
import { getActivePickupLocations, type PickupLocationV2 } from '@/lib/v2/pickup-locations'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/v2/ui/button'
import { SectionHeading } from '@/components/v2/section-heading'
import { CulqiPayButton } from '@/components/v2/culqi-pay-button'

const DELIVERY_TYPES = [
  { id: 'delivery', name: 'Delivery', description: 'Recibe tu pedido en una dirección guardada', icon: Truck },
  { id: 'pickup', name: 'Recojo en tienda', description: 'Pasa por tu pedido cuando esté listo', icon: Store },
] as const

const PAYMENT_METHODS = [
  { id: 'cash', name: 'Efectivo', description: 'Paga cuando recibas tu pedido' },
  { id: 'card', name: 'Tarjeta', description: 'Visa, Mastercard, Amex' },
  { id: 'transfer', name: 'Transferencia', description: 'A nuestra cuenta bancaria' },
  { id: 'culqi', name: 'Pago online (Culqi)', description: 'Tarjeta procesada al instante — modo de prueba' },
] as const

export default function V2CheckoutPage() {
  const router = useRouter()
  const { lines, subtotal, clear } = useCartV2()
  const { user, loading: userLoading } = useUserV2()

  const [addresses, setAddresses] = useState<CustomerAddressV2[]>([])
  const [addressesLoading, setAddressesLoading] = useState(true)
  const [pickupLocations, setPickupLocations] = useState<PickupLocationV2[]>([])
  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery')
  const [addressId, setAddressId] = useState('')
  const [pickupLocationId, setPickupLocationId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer' | 'culqi'>('cash')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [pendingCulqiOrder, setPendingCulqiOrder] = useState<{ orderId: string; total: number } | null>(null)

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login?redirectTo=/checkout')
      return
    }
    if (user && lines.length === 0) {
      router.push('/cart')
      return
    }
    if (!user) return

    let active = true
    ;(async () => {
      try {
        const supabase = createClient()
        const [addressData, pickupData] = await Promise.all([
          getCustomerAddressesV2(supabase, user.id),
          getActivePickupLocations(supabase),
        ])
        if (!active) return
        setAddresses(addressData)
        const defaultAddress = addressData.find((address) => address.is_default)
        setAddressId(defaultAddress?.id ?? addressData[0]?.id ?? '')
        setPickupLocations(pickupData)
        setPickupLocationId(pickupData[0]?.id ?? '')
      } finally {
        if (active) setAddressesLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [user, userLoading, lines.length, router])

  const deliveryFee = deliveryType === 'pickup' ? 0 : 5
  const total = subtotal + deliveryFee
  const canSubmit =
    !submitting && (deliveryType === 'pickup' ? Boolean(pickupLocationId) : Boolean(addressId))

  const handleSubmit = async () => {
    setError('')
    if (deliveryType === 'delivery' && !addressId) {
      setError('Selecciona una dirección de entrega.')
      return
    }
    if (deliveryType === 'pickup' && !pickupLocationId) {
      setError('Selecciona un local para recojo.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          addressId,
          pickupLocationId,
          deliveryType,
          paymentMethod,
          notes,
          items: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            optionsLabel: line.optionsLabel,
            extras: line.extras.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
          })),
        }),
      })
      if (response.status === 401) {
        router.push('/login?redirectTo=/checkout')
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'No se pudo crear el pedido.')

      if (paymentMethod === 'culqi') {
        setPendingCulqiOrder({ orderId: result.orderId, total: result.total ?? total })
        setSubmitting(false)
        return
      }

      clear()
      router.push(`/order-success/${result.orderId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el pedido.')
      setSubmitting(false)
    }
  }

  if (userLoading || addressesLoading) {
    return <main className="px-4 py-24 text-center text-[var(--muted)]">Preparando tu checkout…</main>
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <SectionHeading eyebrow="Checkout" title="Finalizar compra" align="left" className="mb-8" />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section>
            <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              Tipo de entrega
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {DELIVERY_TYPES.map((type) => (
                <OptionCard
                  key={type.id}
                  active={deliveryType === type.id}
                  onClick={() => setDeliveryType(type.id)}
                  icon={<type.icon className="h-4 w-4" />}
                  title={type.name}
                  description={type.description}
                />
              ))}
            </div>
          </section>

          {deliveryType === 'delivery' && (
            <section>
              <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
                <MapPin className="h-4 w-4 text-[var(--brand)]" />
                Dirección de entrega
              </h2>
              {addresses.length > 0 ? (
                <div className="space-y-2">
                  {addresses.map((address) => (
                    <OptionCard
                      key={address.id}
                      active={addressId === address.id}
                      onClick={() => setAddressId(address.id)}
                      title={`${address.street} ${address.number}${address.apartment ? `, Apt. ${address.apartment}` : ''}`}
                      description={`${address.district}, ${address.city} · Tel: ${address.phone}`}
                      badge={address.is_default ? 'Predeterminada' : undefined}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-4 text-sm text-[var(--muted)]">
                  No tienes direcciones guardadas todavía.
                </p>
              )}
              <Button asChild variant="outline" className="mt-3 w-full">
                <Link href="/profile/addresses">
                  <Plus className="h-4 w-4" />
                  Agregar nueva dirección
                </Link>
              </Button>
            </section>
          )}

          {deliveryType === 'pickup' && (
            <section>
              <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
                <Store className="h-4 w-4 text-[var(--brand)]" />
                Local de recojo
              </h2>
              {pickupLocations.length > 0 ? (
                <div className="space-y-2">
                  {pickupLocations.map((location) => (
                    <OptionCard
                      key={location.id}
                      active={pickupLocationId === location.id}
                      onClick={() => setPickupLocationId(location.id)}
                      title={location.name}
                      description={`${location.address}, ${location.district}${location.opening_hours ? ` · ${location.opening_hours}` : ''}`}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-4 text-sm text-[var(--muted)]">
                  No hay locales disponibles para recojo en este momento.
                </p>
              )}
            </section>
          )}

          <section>
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              <CreditCard className="h-4 w-4 text-[var(--brand)]" />
              Método de pago
            </h2>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((method) => (
                <OptionCard
                  key={method.id}
                  active={paymentMethod === method.id}
                  onClick={() => setPaymentMethod(method.id)}
                  title={method.name}
                  description={method.description}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              Notas del pedido
            </h2>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ej: Llamar antes de llegar, dejar en puerta, etc."
              className="min-h-24 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-4 py-3 text-sm outline-none transition focus:border-[var(--brand)]"
            />
          </section>
        </div>

        <div>
          <div className="sticky top-24 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <h2 className="font-display mb-4 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
              Resumen del pedido
            </h2>

            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {lines.map((line) => (
                <div key={line.cartKey} className="flex justify-between gap-3 text-sm">
                  <span className="text-[var(--ink)]">
                    {line.productName} ×{line.quantity}
                  </span>
                  <span className="shrink-0 font-bold text-[var(--brand-ink)]">
                    S/ {(line.unitPrice * line.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-[var(--border-c)] pt-4 text-sm">
              <div className="flex justify-between text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-bold text-[var(--ink)]">S/ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>Envío</span>
                <span className="font-bold text-[var(--ink)]">S/ {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex items-end justify-between border-t border-[var(--border-c)] pt-3 text-base">
                <span className="font-bold text-[var(--ink)]">Total</span>
                <span className="text-xl font-bold text-[var(--brand-ink)]">S/ {total.toFixed(2)}</span>
              </div>
            </div>

            {error && <p className="mt-3 text-sm text-[var(--status-cancelled)]">{error}</p>}

            {pendingCulqiOrder ? (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-[var(--muted)]">
                  Pedido creado. Completa el pago para confirmarlo — podés reintentar sin perder el pedido.
                </p>
                <CulqiPayButton
                  orderId={pendingCulqiOrder.orderId}
                  amount={pendingCulqiOrder.total}
                  email={user?.email ?? ''}
                  description={`Pedido #${pendingCulqiOrder.orderId.slice(0, 8).toUpperCase()}`}
                  onSuccess={() => {
                    clear()
                    router.push(`/order-success/${pendingCulqiOrder.orderId}`)
                  }}
                  onError={(message) => setError(message)}
                />
              </div>
            ) : (
              <Button size="lg" className="mt-4 w-full" onClick={handleSubmit} disabled={!canSubmit}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {submitting ? 'Procesando…' : 'Confirmar pedido'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

function OptionCard({
  active,
  onClick,
  icon,
  title,
  description,
  badge,
}: {
  active: boolean
  onClick: () => void
  icon?: ReactNode
  title: string
  description: string
  badge?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-[var(--radius-v2)] border p-4 text-left transition ${
        active ? 'border-[var(--brand)] bg-[var(--brand)]/5' : 'border-[var(--border-c)] hover:border-[var(--brand)]/50'
      }`}
    >
      <span
        className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${
          active ? 'border-[var(--brand)] bg-[var(--brand)]' : 'border-[var(--border-c)]'
        }`}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-bold text-[var(--ink)]">
          {icon}
          {title}
        </span>
        <span className="mt-0.5 block text-sm text-[var(--muted)]">{description}</span>
      </span>
      {badge && (
        <span className="shrink-0 rounded-full bg-[var(--brand)] px-2.5 py-1 text-xs font-bold text-white">{badge}</span>
      )}
    </button>
  )
}
