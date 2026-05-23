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
import { ChevronLeft, Clock, CreditCard, MapPin, Package } from 'lucide-react'

const STATUS_STEPS = [
  { key: 'pending', label: 'Pedido recibido' },
  { key: 'confirmed', label: 'Confirmado' },
  { key: 'preparing', label: 'En preparación' },
  { key: 'in_transit', label: 'En camino' },
  { key: 'delivered', label: 'Entregado' },
]

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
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
            description="No encontramos información para este pedido."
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <Button asChild variant="ghost" size="icon">
          <Link href="/orders" aria-label="Volver a mis pedidos">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-foreground">
              Pedido #{order.id.slice(0, 8).toUpperCase()}
            </h1>
            <Badge variant="secondary">{STATUS_LABELS[order.status] || order.status}</Badge>
          </div>
          <p className="text-muted-foreground">
            {new Date(order.created_at).toLocaleString('es-PE')}
          </p>
        </div>
      </div>

      {order.status === 'cancelled' ? (
        <ClientAlert variant="error">Este pedido fue cancelado.</ClientAlert>
      ) : (
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-5">
              {STATUS_STEPS.map((step, index) => {
                const active = index <= normalizedStepIndex

                return (
                  <div key={step.key} className="flex items-center gap-3 sm:flex-col sm:items-start">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {index + 1}
                    </div>
                    <p className={active ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                      {step.label}
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Productos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.length > 0 ? (
                items.map((item) => {
                  const itemTotal = item.price_at_purchase * item.quantity
                  const extrasTotal = (item.extras || []).reduce(
                    (sum, extra) => sum + extra.price_at_purchase * extra.quantity,
                    0,
                  )

                  return (
                    <div key={item.id} className="border-b pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-foreground">
                            {item.product?.name || 'Producto'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Cantidad: {item.quantity} x S/. {item.price_at_purchase.toFixed(2)}
                          </p>
                        </div>
                        <p className="font-bold text-primary">S/. {itemTotal.toFixed(2)}</p>
                      </div>
                      {(item.extras || []).length > 0 && (
                        <div className="mt-3 rounded-lg bg-muted/40 p-3">
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                            Extras
                          </p>
                          {(item.extras || []).map((extra) => (
                            <div key={extra.id} className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                {extra.name} x{extra.quantity}
                              </span>
                              <span className="font-medium">
                                S/. {(extra.price_at_purchase * extra.quantity).toFixed(2)}
                              </span>
                            </div>
                          ))}
                          <div className="mt-2 flex justify-between border-t pt-2 text-sm font-semibold">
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Entrega
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {address ? (
                <>
                  <p className="font-medium text-foreground">
                    {address.street} {address.number}
                    {address.apartment && `, Apt. ${address.apartment}`}
                  </p>
                  <p className="text-muted-foreground">
                    {address.district}, {address.city}
                  </p>
                  <p className="text-muted-foreground">Tel: {address.phone}</p>
                </>
              ) : (
                <p className="text-muted-foreground">Recojo en tienda o entrega sin dirección registrada.</p>
              )}
            </CardContent>
          </Card>

          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Resumen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {payments.length > 0 && (
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                    <CreditCard className="h-4 w-4" />
                    Pago
                  </div>
                  {payments.map((payment) => (
                    <div key={payment.id} className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Método:</span>
                        <span className="font-medium">
                          {PAYMENT_METHOD_LABELS[payment.method] || payment.method}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Estado:</span>
                        <span className="font-medium">
                          {PAYMENT_STATUS_LABELS[payment.status] || payment.status}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Monto:</span>
                        <span className="font-medium">S/. {payment.amount.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">S/. {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Envío:</span>
                  <span className="font-medium">S/. {deliveryFee.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm text-green-700">
                    <span>Descuento:</span>
                    <span className="font-medium">- S/. {discount.toFixed(2)}</span>
                  </div>
                )}
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between">
                  <span className="font-bold text-foreground">Total:</span>
                  <span className="text-lg font-bold text-primary">
                    S/. {order.total.toFixed(2)}
                  </span>
                </div>
              </div>

              {order.estimated_delivery_time && (
                <div className="rounded-lg bg-accent/10 p-3">
                  <div className="mb-1 flex items-center gap-2 text-sm font-medium text-foreground">
                    <Clock className="h-4 w-4" />
                    Entrega estimada
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.estimated_delivery_time).toLocaleString('es-PE')}
                  </p>
                </div>
              )}

              <Button asChild className="w-full bg-primary hover:bg-primary/90">
                <Link href="/orders">Volver a mis pedidos</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
