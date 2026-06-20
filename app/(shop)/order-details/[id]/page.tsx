'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ClientAlert,
  ClientEmptyState,
  ClientPageLoader,
} from '@/components/shop/client-feedback'
import { Badge } from '@/components/ui/badge'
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
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  MapPin,
  Package,
  ReceiptText,
  Store,
  Truck,
  XCircle,
} from 'lucide-react'

const STATUS_STEPS = [
  { key: 'pending', label: 'Recibido', icon: ReceiptText },
  { key: 'confirmed', label: 'Confirmado', icon: CheckCircle2 },
  { key: 'preparing', label: 'Preparacion', icon: Package },
  { key: 'in_transit', label: 'En camino', icon: Truck },
  { key: 'delivered', label: 'Entregado', icon: CheckCircle2 },
]

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'En preparacion',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

const STATUS_BADGE_STYLES: Record<string, string> = {
  pending: 'border-yellow-200 bg-yellow-50 text-yellow-800',
  confirmed: 'border-blue-200 bg-blue-50 text-blue-800',
  preparing: 'border-orange-200 bg-orange-50 text-orange-800',
  in_transit: 'border-purple-200 bg-purple-50 text-purple-800',
  delivered: 'border-green-200 bg-green-50 text-green-800',
  cancelled: 'border-red-200 bg-red-50 text-red-800',
}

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

export default function OrderDetailsPage() {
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
    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      loadOrderDetails(user.id)
    }
  }, [orderId, user, userLoading, router])

  const loadOrderDetails = async (userId: string) => {
    setError('')

    try {
      const supabase = createClient()
      const bundle = await getCustomerOrderBundle(supabase, orderId, userId)

      setOrder(bundle.order)
      setItems(bundle.items)
      setPayments(bundle.payments)
      setAddress(bundle.address)
    } catch (error) {
      console.error('Error loading order details:', error)
      setError('No se pudo cargar el pedido. Verifica que exista y pertenezca a tu cuenta.')
    } finally {
      setLoading(false)
    }
  }

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando detalle del pedido..." />
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Button asChild variant="ghost" className="mb-6">
          <Link href="/orders">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Volver a mis pedidos
          </Link>
        </Button>
        {error ? (
          <ClientAlert variant="error">{error}</ClientAlert>
        ) : (
          <ClientEmptyState
            icon={<Package />}
            title="Pedido no encontrado"
            description="No encontramos informacion para este pedido."
            actionLabel="Ver mis pedidos"
            actionHref="/orders"
          />
        )}
      </div>
    )
  }

  const currentStepIndex = STATUS_STEPS.findIndex((step) => step.key === order.status)
  const normalizedStepIndex = order.status === 'cancelled' ? -1 : Math.max(0, currentStepIndex)
  const subtotal = order.subtotal ?? 0
  const deliveryFee = order.delivery_fee ?? 0
  const discount = order.discount ?? 0
  const shortOrderId = order.id.slice(0, 8).toUpperCase()
  const statusStyle = STATUS_BADGE_STYLES[order.status] || STATUS_BADGE_STYLES.pending

  return (
    <div className="menu-stage">
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Button asChild variant="ghost" className="mb-5 rounded-full font-black">
          <Link href="/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Mis pedidos
          </Link>
        </Button>

        <div className="rounded-[28px] border border-[#ead2bb] bg-[#fffaf2] p-6 shadow-[0_18px_45px_rgba(49,24,10,0.1)] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge className={`rounded-full border px-3 py-1 font-black ${statusStyle}`}>
                  {STATUS_LABELS[order.status] || order.status}
                </Badge>
                <span className="text-sm font-bold text-muted-foreground">
                  {new Date(order.created_at).toLocaleString('es-PE')}
                </span>
              </div>
              <p className="mt-5 text-xs font-black uppercase tracking-[0.35em] text-primary">
                Detalle del pedido
              </p>
              <h1 className="mt-3 font-mono text-4xl font-black uppercase leading-none text-foreground sm:text-5xl">
                #{shortOrderId}
              </h1>
            </div>

            <div className="rounded-2xl bg-[#1f6b36] p-5 text-white">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-white/65">Total</p>
              <p className="mt-1 text-4xl font-black">S/. {order.total.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {order.status === 'cancelled' ? (
          <div className="mt-6">
            <ClientAlert variant="error">Este pedido fue cancelado.</ClientAlert>
          </div>
        ) : (
          <Card className="mt-6 rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
            <CardContent className="p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-5">
                {STATUS_STEPS.map((step, index) => {
                  const active = index <= normalizedStepIndex
                  const StepIcon = step.icon

                  return (
                    <div key={step.key} className="relative flex gap-3 sm:block">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black ${
                          active ? 'bg-primary text-primary-foreground' : 'bg-[#efe1d0] text-[#7b5b45]'
                        }`}
                      >
                        <StepIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 sm:mt-3">
                        <p className={active ? 'font-black text-foreground' : 'font-bold text-muted-foreground'}>
                          {step.label}
                        </p>
                        <p className="text-xs font-semibold text-muted-foreground">
                          Paso {index + 1}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Card className="rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black">
                  <Package className="h-5 w-5 text-primary" />
                  Productos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.length > 0 ? (
                  items.map((item) => {
                    const itemTotal = item.price_at_purchase * item.quantity
                    const extrasTotal = (item.extras || []).reduce(
                      (sum, extra) => sum + extra.price_at_purchase * extra.quantity,
                      0,
                    )

                    return (
                      <div key={item.id} className="rounded-2xl border border-[#f0ddc8] bg-[#fffaf2] p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-lg font-black text-foreground">
                              {item.product?.name || 'Producto'}
                            </p>
                            <p className="text-sm font-semibold text-muted-foreground">
                              Cantidad: {item.quantity} x S/. {item.price_at_purchase.toFixed(2)}
                            </p>
                          </div>
                          <p className="whitespace-nowrap text-lg font-black text-primary">
                            S/. {itemTotal.toFixed(2)}
                          </p>
                        </div>
                        {(item.extras || []).length > 0 && (
                          <div className="mt-4 rounded-xl bg-white p-3">
                            <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
                              Extras
                            </p>
                            {(item.extras || []).map((extra) => (
                              <div key={extra.id} className="flex justify-between text-sm font-semibold">
                                <span className="text-muted-foreground">
                                  {extra.name} x{extra.quantity}
                                </span>
                                <span>
                                  S/. {(extra.price_at_purchase * extra.quantity).toFixed(2)}
                                </span>
                              </div>
                            ))}
                            <div className="mt-2 flex justify-between border-t border-[#ead2bb] pt-2 text-sm font-black">
                              <span>Total extras</span>
                              <span>S/. {extrasTotal.toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })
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
                    <p className="font-semibold text-muted-foreground">
                      {address.district}, {address.city}
                    </p>
                    <p className="font-semibold text-muted-foreground">Tel: {address.phone}</p>
                  </div>
                ) : (
                  <div className="flex gap-3 rounded-2xl bg-[#fffaf2] p-4">
                    <Store className="h-5 w-5 text-primary" />
                    <p className="font-semibold text-muted-foreground">
                      Recojo en tienda o entrega sin direccion registrada.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {order.notes && (
              <Card className="rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-black">Notas</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="rounded-2xl bg-[#fffaf2] p-4 font-semibold text-muted-foreground">
                    {order.notes}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="rounded-[24px] border-[#ead2bb] bg-white shadow-[0_18px_40px_rgba(49,24,10,0.1)]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-black">
                  <ReceiptText className="h-5 w-5 text-primary" />
                  Resumen
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {payments.length > 0 && (
                  <div className="space-y-3">
                    {payments.map((payment) => (
                      <div key={payment.id} className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-4">
                        <div className="mb-3 flex items-center gap-2 text-sm font-black text-foreground">
                          <CreditCard className="h-4 w-4 text-primary" />
                          Pago
                        </div>
                        <div className="space-y-2 text-sm font-semibold">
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
                  <div className="flex items-center justify-between">
                    <span className="font-black">Total</span>
                    <span className="text-2xl font-black">S/. {order.total.toFixed(2)}</span>
                  </div>
                </div>

                {order.estimated_delivery_time && (
                  <div className="rounded-2xl bg-[#fff4d7] p-4">
                    <div className="mb-1 flex items-center gap-2 text-sm font-black text-foreground">
                      <Clock className="h-4 w-4" />
                      Entrega estimada
                    </div>
                    <p className="text-sm font-semibold text-muted-foreground">
                      {new Date(order.estimated_delivery_time).toLocaleString('es-PE')}
                    </p>
                  </div>
                )}

                <Button asChild className="commerce-cta-green w-full">
                  <Link href="/orders">Volver a mis pedidos</Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </div>
  )
}
