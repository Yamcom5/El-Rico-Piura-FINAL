'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { ChevronLeft, Clock, Loader2, MapPin, User } from 'lucide-react'

interface Order {
  id: string
  user_id: string
  address_id: string | null
  status: string
  subtotal: number | null
  delivery_fee: number | null
  discount: number | null
  total: number
  notes: string | null
  created_at: string
  estimated_delivery_time?: string | null
}

interface OrderItem {
  id: string
  quantity: number
  price_at_purchase: number
  product?: {
    name: string
  } | null
  extras?: OrderItemExtra[]
}

interface OrderItemExtra {
  id: string
  order_item_id: string
  name: string
  quantity: number
  price_at_purchase: number
}

interface Address {
  street: string
  number: string
  apartment?: string | null
  district: string
  city: string
  phone: string
}

interface Payment {
  id: string
  method: string
  status: string
  amount: number
}

interface Profile {
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

const ORDER_STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export default function AdminOrderDetailsPage() {
  const params = useParams()
  const orderId = params.id as string
  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<OrderItem[]>([])
  const [address, setAddress] = useState<Address | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusValue, setStatusValue] = useState('')
  const [savingStatus, setSavingStatus] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [statusError, setStatusError] = useState('')

  useEffect(() => {
    let mounted = true

    async function loadOrder() {
      setLoading(true)
      setError('')

      try {
        const supabase = createClient()

        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .single()

        if (orderError) throw orderError
        if (!mounted) return

        const currentOrder = orderData as Order
        setOrder(currentOrder)
        setStatusValue(currentOrder.status)

        const [itemsResult, paymentsResult, profileResult, addressResult] = await Promise.all([
          supabase
            .from('order_items')
            .select('id, quantity, price_at_purchase, product:product_id(name)')
            .eq('order_id', orderId),
          supabase
            .from('payments')
            .select('id, method, status, amount')
            .eq('order_id', orderId),
          supabase
            .from('profiles')
            .select('first_name, last_name, phone')
            .eq('id', currentOrder.user_id)
            .maybeSingle(),
          currentOrder.address_id
            ? supabase
                .from('addresses')
                .select('street, number, apartment, district, city, phone')
                .eq('id', currentOrder.address_id)
                .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        ])

        if (itemsResult.error) throw itemsResult.error
        if (paymentsResult.error) throw paymentsResult.error
        if (profileResult.error) throw profileResult.error
        if (addressResult.error) throw addressResult.error
        if (!mounted) return

        const loadedItems = (itemsResult.data || []) as OrderItem[]
        const itemIds = loadedItems.map((item) => item.id)
        const extrasResult = itemIds.length > 0
          ? await supabase
              .from('order_item_extras')
              .select('id, order_item_id, name, quantity, price_at_purchase')
              .in('order_item_id', itemIds)
          : { data: [], error: null }

        if (extrasResult.error) throw extrasResult.error
        if (!mounted) return

        const extrasByItem = new Map<string, OrderItemExtra[]>()
        ;((extrasResult.data || []) as OrderItemExtra[]).forEach((extra) => {
          const current = extrasByItem.get(extra.order_item_id) || []
          current.push(extra)
          extrasByItem.set(extra.order_item_id, current)
        })

        setItems(loadedItems.map((item) => ({ ...item, extras: extrasByItem.get(item.id) || [] })))
        setPayments((paymentsResult.data || []) as Payment[])
        setProfile((profileResult.data as Profile | null) || null)
        setAddress((addressResult.data as Address | null) || null)
      } catch (err) {
        console.error('Error loading admin order details:', err)
        if (mounted) setError('No se pudo cargar el pedido.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadOrder()

    return () => {
      mounted = false
    }
  }, [orderId])

  const handleStatusUpdate = async () => {
    if (!order || !statusValue || statusValue === order.status) return

    setSavingStatus(true)
    setStatusMessage('')
    setStatusError('')

    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ status: statusValue }),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'No se pudo actualizar el estado.')
      }

      setOrder({ ...order, status: statusValue })
      setStatusMessage('Estado actualizado correctamente.')
    } catch (err) {
      console.error('Error updating order status:', err)
      setStatusError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.')
    } finally {
      setSavingStatus(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost">
          <Link href="/admin/orders">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Volver a órdenes
          </Link>
        </Button>
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            {error || 'Pedido no encontrado.'}
          </CardContent>
        </Card>
      </div>
    )
  }

  const subtotal = order.subtotal ?? 0
  const deliveryFee = order.delivery_fee ?? 0
  const discount = order.discount ?? 0
  const customerName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ')

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/admin/orders">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Orden #{order.id.slice(0, 8).toUpperCase()}
            </h1>
            <p className="text-muted-foreground">
              {new Date(order.created_at).toLocaleString('es-PE')}
            </p>
          </div>
        </div>
        <Badge className="w-fit capitalize">{STATUS_LABELS[order.status] || order.status}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Productos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {items.length > 0 ? (
                items.map((item) => {
                  const itemTotal = item.quantity * item.price_at_purchase
                  const extrasTotal = (item.extras || []).reduce(
                    (sum, extra) => sum + extra.quantity * extra.price_at_purchase,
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
                                S/. {(extra.quantity * extra.price_at_purchase).toFixed(2)}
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

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-medium text-foreground">
                {customerName || 'Cliente sin nombre'}
              </p>
              <p className="font-mono text-xs text-muted-foreground">{order.user_id}</p>
              <p className="text-muted-foreground">{profile?.phone || 'Sin teléfono'}</p>
            </CardContent>
          </Card>

          {address && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Dirección
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="font-medium text-foreground">
                  {address.street} {address.number}
                  {address.apartment ? `, Apt. ${address.apartment}` : ''}
                </p>
                <p className="text-muted-foreground">
                  {address.district}, {address.city}
                </p>
                <p className="text-muted-foreground">Tel: {address.phone}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Pago</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {payments.length > 0 ? (
                payments.map((payment) => (
                  <div key={payment.id} className="rounded border p-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Método</span>
                      <span className="font-medium capitalize">{payment.method}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Estado</span>
                      <span className="font-medium capitalize">{payment.status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Monto</span>
                      <span className="font-bold text-primary">
                        S/. {payment.amount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">Sin pagos registrados.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Estado del pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(statusError || statusMessage) && (
                <div
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    statusError
                      ? 'border-destructive/30 bg-destructive/10 text-destructive'
                      : 'border-green-200 bg-green-50 text-green-800'
                  }`}
                >
                  {statusError || statusMessage}
                </div>
              )}
              <select
                value={statusValue}
                onChange={(event) => setStatusValue(event.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                aria-label="Estado del pedido"
              >
                {ORDER_STATUS_OPTIONS.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <Button
                onClick={handleStatusUpdate}
                disabled={savingStatus || !order || statusValue === order.status}
                className="w-full"
              >
                {savingStatus ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Actualizar estado'
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resumen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>S/. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Envío</span>
                <span>S/. {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Descuento</span>
                <span>S/. {discount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-base font-bold">
                <span>Total</span>
                <span className="text-primary">S/. {order.total.toFixed(2)}</span>
              </div>
              {order.estimated_delivery_time && (
                <div className="rounded bg-accent/10 p-3">
                  <div className="mb-1 flex items-center gap-2 font-medium">
                    <Clock className="h-4 w-4" />
                    Entrega estimada
                  </div>
                  <p className="text-muted-foreground">
                    {new Date(order.estimated_delivery_time).toLocaleString('es-PE')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
