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
import { CheckCircle2, Clock, CreditCard, MapPin, Package } from 'lucide-react'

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
        setError('No se pudo cargar la confirmación del pedido.')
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
    return <ClientPageLoader label="Cargando confirmación del pedido..." />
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
            description="No encontramos información para esta confirmación."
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

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-green-600" />
        <h1 className="mb-2 text-3xl font-bold text-foreground">¡Pedido confirmado!</h1>
        <p className="text-lg text-muted-foreground">
          Hemos recibido tu pedido y lo prepararemos de inmediato.
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Número de pedido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="break-all font-mono text-2xl font-bold text-primary">{order.id}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Fecha: {new Date(order.created_at).toLocaleDateString('es-PE')} a las{' '}
              {new Date(order.created_at).toLocaleTimeString('es-PE')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Entrega
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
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

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Estado del pedido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                ['Pedido recibido', 'Tu pedido fue registrado correctamente.', true],
                ['En preparación', 'El equipo preparará tu comida con cuidado.', false],
                ['En camino', 'Te avisaremos cuando el pedido salga.', false],
                ['Entregado', 'El pedido llegará a su destino.', false],
              ].map(([title, description, active]) => (
                <div key={String(title)} className="flex items-start gap-4">
                  <div
                    className={`mt-1.5 h-3 w-3 flex-shrink-0 rounded-full ${
                      active ? 'bg-green-600' : 'bg-gray-300'
                    }`}
                  />
                  <div>
                    <p className="font-medium text-foreground">{title}</p>
                    <p className="text-sm text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen del pedido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.length > 0 && (
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="rounded-lg border bg-muted/20 p-3">
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-foreground">{item.product?.name || 'Producto'}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} x S/. {item.price_at_purchase.toFixed(2)}
                        </p>
                      </div>
                      <span className="font-bold text-primary">
                        S/. {(item.quantity * item.price_at_purchase).toFixed(2)}
                      </span>
                    </div>
                    {(item.extras || []).length > 0 && (
                      <div className="mt-3 space-y-1 border-t pt-2">
                        {(item.extras || []).map((extra) => (
                          <div key={extra.id} className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              {extra.name} x{extra.quantity}
                            </span>
                            <span>
                              S/. {(extra.price_at_purchase * extra.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>S/. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Envio</span>
                <span>S/. {deliveryFee.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Descuento</span>
                  <span>- S/. {discount.toFixed(2)}</span>
                </div>
              )}
            </div>
            <p className="border-t pt-4 text-3xl font-bold text-primary">
              S/. {order.total.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        {payments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Pago
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.map((payment) => (
                <div key={payment.id} className="rounded-lg border bg-secondary/30 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Método</span>
                    <span className="font-medium">
                      {PAYMENT_METHOD_LABELS[payment.method] || payment.method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estado</span>
                    <span className="font-medium">
                      {PAYMENT_STATUS_LABELS[payment.status] || payment.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monto</span>
                    <span className="font-bold text-primary">S/. {payment.amount.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="space-y-3 pt-6">
          <Button asChild className="w-full bg-primary hover:bg-primary/90" size="lg">
            <Link href="/orders">Ver mis pedidos</Link>
          </Button>
          <Button asChild variant="outline" className="w-full" size="lg">
            <Link href="/shop">Seguir comprando</Link>
          </Button>
        </div>

        <div className="rounded-lg bg-accent/10 p-4 text-center">
          <p className="text-sm text-muted-foreground">
            ¿Preguntas sobre tu pedido? Contáctanos desde nuestros canales de atención.
          </p>
        </div>
      </div>
    </div>
  )
}
