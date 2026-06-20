'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ClientAlert,
  ClientEmptyState,
  ClientPageLoader,
} from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useUser } from '@/hooks/use-user'
import {
  getCustomerOrderBundle,
  type CustomerOrderAddress,
  type CustomerOrderDetail,
  type CustomerOrderItem,
  type CustomerPayment,
} from '@/lib/orders'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  ReceiptText,
  ShoppingBag,
  Store,
} from 'lucide-react'

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
}

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  processing: 'En proceso',
  paid: 'Pagado',
  failed: 'Fallido',
  cancelled: 'Cancelado',
}

const TRACKING_STEPS = [
  ['Pedido recibido', 'Ya tenemos tu orden en cocina.', true],
  ['Preparacion', 'El equipo prepara tus platos.', false],
  ['Salida', 'Te avisaremos cuando vaya en camino.', false],
  ['Entrega', 'Disfruta tu pedido caliente.', false],
] as const

export default function OrderSuccessPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id as string
  const { user, loading: userLoading } = useUser()
  const [order, setOrder] = useState<CustomerOrderDetail | null>(null)
  const [items, setItems] = useState<CustomerOrderItem[]>([])
  const [address, setAddress] = useState<CustomerOrderAddress | null>(null)
  const [payments, setPayments] = useState<CustomerPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadOrder() {
      if (!user) return
      setError('')

      try {
        const supabase = createClient()
        const bundle = await getCustomerOrderBundle(supabase, orderId, user.id)

        setOrder(bundle.order)
        setItems(bundle.items)
        setPayments(bundle.payments)
        setAddress(bundle.address)
      } catch (error) {
        console.error('Error loading order:', error)
        setError('No se pudo cargar la confirmacion del pedido.')
      } finally {
        setLoading(false)
      }
    }

    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      loadOrder()
    }
  }, [orderId, router, user, userLoading])

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando confirmacion del pedido..." />
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        {error ? (
          <ClientAlert variant="error">{error}</ClientAlert>
        ) : (
          <ClientEmptyState
            icon={<Package />}
            title="Pedido no encontrado"
            description="No encontramos informacion para esta confirmacion."
            actionLabel="Ver mis pedidos"
            actionHref="/orders"
          />
        )}
      </div>
    )
  }

  const subtotal = order.subtotal ?? 0
  const deliveryFee = order.delivery_fee ?? 0
  const discount = order.discount ?? 0
  const shortOrderId = order.id.slice(0, 8).toUpperCase()

  return (
    <div className="menu-stage">
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[28px] border border-[#ead2bb] bg-[#fffaf2] shadow-[0_20px_55px_rgba(49,24,10,0.12)]">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <div className="bg-[#1f6b36] p-6 text-white sm:p-8 lg:p-10">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c8f000] text-[#1f2b12] shadow-lg">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <p className="mt-8 text-xs font-black uppercase tracking-[0.35em] text-[#ffe16a]">
                Pedido confirmado
              </p>
              <h1 className="mt-3 max-w-xl text-4xl font-black uppercase leading-none sm:text-5xl">
                Tu pedido ya entro a cocina.
              </h1>
              <p className="mt-5 max-w-lg text-base font-semibold text-white/80">
                Recibimos tu orden y la estamos preparando con los datos registrados en tu cuenta.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/60">
                    Pedido
                  </p>
                  <p className="mt-2 font-mono text-2xl font-black">#{shortOrderId}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/60">
                    Total
                  </p>
                  <p className="mt-2 text-2xl font-black">S/. {order.total.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 lg:p-10">
              <div className="flex items-start gap-3 rounded-2xl border border-[#ead2bb] bg-white p-4">
                <Clock className="mt-1 h-5 w-5 text-primary" />
                <div>
                  <p className="font-black text-foreground">Seguimiento del pedido</p>
                  <p className="text-sm font-medium text-muted-foreground">
                    {new Date(order.created_at).toLocaleDateString('es-PE')} a las{' '}
                    {new Date(order.created_at).toLocaleTimeString('es-PE')}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {TRACKING_STEPS.map(([title, description, active], index) => (
                  <div key={title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-black ${
                          active ? 'bg-primary text-primary-foreground' : 'bg-[#efe1d0] text-[#7b5b45]'
                        }`}
                      >
                        {index + 1}
                      </div>
                      {index < TRACKING_STEPS.length - 1 && (
                        <div className="mt-2 h-9 w-px bg-[#ead2bb]" />
                      )}
                    </div>
                    <div className="pb-2">
                      <p className="font-black text-foreground">{title}</p>
                      <p className="text-sm font-medium text-muted-foreground">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Card className="overflow-hidden rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black">
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  Resumen del pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.length > 0 ? (
                  items.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-[#f0ddc8] bg-[#fffaf2] p-4">
                      <div className="flex justify-between gap-4">
                        <div>
                          <p className="font-black text-foreground">{item.product?.name || 'Producto'}</p>
                          <p className="text-sm font-semibold text-muted-foreground">
                            {item.quantity} x S/. {item.price_at_purchase.toFixed(2)}
                          </p>
                        </div>
                        <span className="whitespace-nowrap text-lg font-black text-primary">
                          S/. {(item.quantity * item.price_at_purchase).toFixed(2)}
                        </span>
                      </div>
                      {(item.extras || []).length > 0 && (
                        <div className="mt-3 space-y-1 border-t border-[#ead2bb] pt-3">
                          {(item.extras || []).map((extra) => (
                            <div key={extra.id} className="flex justify-between text-sm">
                              <span className="font-medium text-muted-foreground">
                                {extra.name} x{extra.quantity}
                              </span>
                              <span className="font-bold">
                                S/. {(extra.price_at_purchase * extra.quantity).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No hay productos registrados.</p>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black">
                  <MapPin className="h-5 w-5 text-primary" />
                  Entrega
                </CardTitle>
              </CardHeader>
              <CardContent>
                {address ? (
                  <div className="rounded-2xl bg-[#fffaf2] p-4">
                    <p className="font-black text-foreground">
                      {address.street} {address.number}
                      {address.apartment && `, Apt. ${address.apartment}`}
                    </p>
                    <p className="font-medium text-muted-foreground">
                      {address.district}, {address.city}
                    </p>
                    <p className="font-medium text-muted-foreground">Tel: {address.phone}</p>
                  </div>
                ) : (
                  <div className="flex gap-3 rounded-2xl bg-[#fffaf2] p-4">
                    <Store className="h-5 w-5 text-primary" />
                    <p className="font-medium text-muted-foreground">
                      Recojo en tienda o entrega sin direccion registrada.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <Card className="rounded-[24px] border-[#ead2bb] bg-white shadow-[0_18px_40px_rgba(49,24,10,0.1)]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black">
                  <ReceiptText className="h-5 w-5 text-primary" />
                  Total pagado
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm font-semibold">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>S/. {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Envio</span>
                    <span>S/. {deliveryFee.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#1f6b36]">
                      <span>Descuento</span>
                      <span>- S/. {discount.toFixed(2)}</span>
                    </div>
                  )}
                </div>
                <div className="rounded-2xl bg-[#1f6b36] p-5 text-white">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/65">Total</p>
                  <p className="mt-1 text-4xl font-black">S/. {order.total.toFixed(2)}</p>
                </div>

                {payments.length > 0 && (
                  <div className="space-y-3">
                    {payments.map((payment) => (
                      <div key={payment.id} className="rounded-2xl border border-[#ead2bb] p-4 text-sm">
                        <div className="mb-3 flex items-center gap-2 font-black">
                          <CreditCard className="h-4 w-4 text-primary" />
                          Pago
                        </div>
                        <div className="space-y-2 font-semibold">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Metodo</span>
                            <span>{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Estado</span>
                            <span>{PAYMENT_STATUS_LABELS[payment.status] || payment.status}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Monto</span>
                            <span>S/. {payment.amount.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 pt-2">
                  <Button asChild className="commerce-cta-green w-full" size="lg">
                    <Link href="/orders">
                      Ver seguimiento
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-12 w-full rounded-xl font-black" size="lg">
                    <Link href="/menu">Seguir comprando</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </div>
  )
}
