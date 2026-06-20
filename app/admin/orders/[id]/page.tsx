'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  ReceiptText,
  Save,
  Truck,
  User,
  XCircle,
} from 'lucide-react'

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
  preparing: 'En preparacion',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

const STATUS_CONFIG: Record<
  string,
  { className: string; icon: typeof Package; description: string }
> = {
  pending: {
    className: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
    description: 'Pedido recibido, pendiente de confirmacion.',
  },
  confirmed: {
    className: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: CheckCircle2,
    description: 'Pedido validado por el equipo.',
  },
  preparing: {
    className: 'border-orange-200 bg-orange-50 text-orange-800',
    icon: Package,
    description: 'Cocina esta preparando los productos.',
  },
  in_transit: {
    className: 'border-violet-200 bg-violet-50 text-violet-800',
    icon: Truck,
    description: 'Pedido listo para reparto o en camino.',
  },
  delivered: {
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
    description: 'Pedido completado.',
  },
  cancelled: {
    className: 'border-red-200 bg-red-50 text-red-800',
    icon: XCircle,
    description: 'Pedido cancelado.',
  },
}

const ORDER_STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}))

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
      <div className="flex min-h-[360px] items-center justify-center">
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">Cargando pedido...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost">
          <Link href="/admin/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a ordenes
          </Link>
        </Button>
        <Card className="rounded-2xl">
          <CardContent className="py-10 text-center font-semibold text-muted-foreground">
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
  const shortOrderId = order.id.slice(0, 8).toUpperCase()
  const currentStatus = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
  const CurrentStatusIcon = currentStatus.icon

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="rounded-full font-black">
        <Link href="/admin/orders">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Ordenes
        </Link>
      </Button>

      <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
        <div className="grid lg:grid-cols-[1fr_360px]">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <Badge className={`gap-1 rounded-full border px-3 py-1 font-black ${currentStatus.className}`}>
                <CurrentStatusIcon className="h-3.5 w-3.5" />
                {STATUS_LABELS[order.status] || order.status}
              </Badge>
              <span className="text-sm font-semibold text-muted-foreground">
                {new Date(order.created_at).toLocaleString('es-PE')}
              </span>
            </div>
            <p className="mt-5 text-xs font-black uppercase tracking-[0.28em] text-primary">
              Pedido admin
            </p>
            <h1 className="mt-3 font-mono text-4xl font-black uppercase text-foreground sm:text-5xl">
              #{shortOrderId}
            </h1>
            <p className="mt-3 max-w-xl text-sm font-semibold text-muted-foreground">
              {currentStatus.description}
            </p>
          </div>
          <div className="border-t bg-muted/30 p-6 lg:border-l lg:border-t-0">
            <p className="text-xs font-black uppercase text-muted-foreground">Total de la orden</p>
            <p className="mt-2 text-4xl font-black text-primary">S/. {order.total.toFixed(2)}</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-background p-3">
                <p className="text-xs font-black text-muted-foreground">Items</p>
                <p className="text-xl font-black">{items.length}</p>
              </div>
              <div className="rounded-xl bg-background p-3">
                <p className="text-xs font-black text-muted-foreground">Envio</p>
                <p className="text-xl font-black">S/. {deliveryFee.toFixed(0)}</p>
              </div>
              <div className="rounded-xl bg-background p-3">
                <p className="text-xs font-black text-muted-foreground">Desc.</p>
                <p className="text-xl font-black">S/. {discount.toFixed(0)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="flex items-center gap-2 text-xl font-black">
                <Package className="h-5 w-5 text-primary" />
                Productos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4 sm:p-5">
              {items.length > 0 ? (
                items.map((item) => {
                  const itemTotal = item.quantity * item.price_at_purchase
                  const extrasTotal = (item.extras || []).reduce(
                    (sum, extra) => sum + extra.quantity * extra.price_at_purchase,
                    0,
                  )

                  return (
                    <div key={item.id} className="rounded-2xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-lg font-black text-foreground">
                            {item.product?.name || 'Producto'}
                          </p>
                          <p className="text-sm font-semibold text-muted-foreground">
                            {item.quantity} x S/. {item.price_at_purchase.toFixed(2)}
                          </p>
                        </div>
                        <p className="whitespace-nowrap text-lg font-black text-primary">
                          S/. {itemTotal.toFixed(2)}
                        </p>
                      </div>
                      {(item.extras || []).length > 0 && (
                        <div className="mt-4 rounded-xl bg-muted/40 p-3">
                          <p className="mb-2 text-xs font-black uppercase text-muted-foreground">
                            Extras
                          </p>
                          {(item.extras || []).map((extra) => (
                            <div key={extra.id} className="flex justify-between text-sm font-semibold">
                              <span className="text-muted-foreground">
                                {extra.name} x{extra.quantity}
                              </span>
                              <span>
                                S/. {(extra.quantity * extra.price_at_purchase).toFixed(2)}
                              </span>
                            </div>
                          ))}
                          <div className="mt-2 flex justify-between border-t pt-2 text-sm font-black">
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
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl font-black">Notas del cliente</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="rounded-2xl bg-muted/40 p-4 font-semibold text-muted-foreground">
                  {order.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card className="rounded-2xl border-primary/20 shadow-sm">
            <CardHeader className="border-b bg-primary/5">
              <CardTitle className="text-xl font-black">Cambiar estado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {(statusError || statusMessage) && (
                <div
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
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
                className="h-12 w-full rounded-xl border bg-background px-3 text-sm font-black text-foreground"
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
                className="h-12 w-full rounded-xl font-black"
              >
                {savingStatus ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Actualizar estado
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl font-black">
                <User className="h-5 w-5 text-primary" />
                Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-lg font-black text-foreground">
                {customerName || 'Cliente sin nombre'}
              </p>
              <p className="break-all font-mono text-xs text-muted-foreground">{order.user_id}</p>
              <p className="font-semibold text-muted-foreground">{profile?.phone || 'Sin telefono'}</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl font-black">
                <MapPin className="h-5 w-5 text-primary" />
                Entrega
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {address ? (
                <>
                  <p className="font-black text-foreground">
                    {address.street} {address.number}
                    {address.apartment ? `, Apt. ${address.apartment}` : ''}
                  </p>
                  <p className="font-semibold text-muted-foreground">
                    {address.district}, {address.city}
                  </p>
                  <p className="font-semibold text-muted-foreground">Tel: {address.phone}</p>
                </>
              ) : (
                <p className="font-semibold text-muted-foreground">
                  Recojo en tienda o direccion no registrada.
                </p>
              )}
              {order.estimated_delivery_time && (
                <div className="mt-3 rounded-xl bg-muted/40 p-3">
                  <div className="mb-1 flex items-center gap-2 font-black">
                    <Clock className="h-4 w-4" />
                    Entrega estimada
                  </div>
                  <p className="font-semibold text-muted-foreground">
                    {new Date(order.estimated_delivery_time).toLocaleString('es-PE')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl font-black">
                <CreditCard className="h-5 w-5 text-primary" />
                Pago y resumen
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {payments.length > 0 ? (
                payments.map((payment) => (
                  <div key={payment.id} className="rounded-xl border bg-background p-3">
                    <div className="flex justify-between font-semibold">
                      <span className="text-muted-foreground">Metodo</span>
                      <span>{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span className="text-muted-foreground">Estado</span>
                      <span>{PAYMENT_STATUS_LABELS[payment.status] || payment.status}</span>
                    </div>
                    <div className="flex justify-between font-black">
                      <span className="text-muted-foreground">Monto</span>
                      <span className="text-primary">S/. {payment.amount.toFixed(2)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="font-semibold text-muted-foreground">Sin pagos registrados.</p>
              )}

              <div className="space-y-2 border-t pt-4 font-semibold">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>S/. {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Envio</span>
                  <span>S/. {deliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Descuento</span>
                  <span>S/. {discount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-primary p-4 text-base font-black text-primary-foreground">
                  <span>Total</span>
                  <span>S/. {order.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
