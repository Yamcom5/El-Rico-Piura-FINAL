'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ClientAlert,
  ClientEmptyState,
  ClientPageLoader,
} from '@/components/shop/client-feedback'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useUser } from '@/hooks/use-user'
import { getCustomerOrders, type CustomerOrder } from '@/lib/orders'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowRight,
  CheckCircle,
  Clock,
  Package,
  ReceiptText,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react'

const STATUS_CONFIG: Record<string, { label: string; tone: string; icon: typeof Package }> = {
  pending: {
    label: 'Pendiente',
    tone: 'border-yellow-200 bg-yellow-50 text-yellow-800',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmado',
    tone: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: CheckCircle,
  },
  preparing: {
    label: 'En preparacion',
    tone: 'border-orange-200 bg-orange-50 text-orange-800',
    icon: Package,
  },
  in_transit: {
    label: 'En camino',
    tone: 'border-purple-200 bg-purple-50 text-purple-800',
    icon: Truck,
  },
  delivered: {
    label: 'Entregado',
    tone: 'border-green-200 bg-green-50 text-green-800',
    icon: CheckCircle,
  },
  cancelled: {
    label: 'Cancelado',
    tone: 'border-red-200 bg-red-50 text-red-800',
    icon: XCircle,
  },
}

export default function OrdersPage() {
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      loadOrders(user.id)
    }
  }, [user, userLoading, router])

  const loadOrders = async (userId: string) => {
    setError('')

    try {
      const supabase = createClient()
      setOrders(await getCustomerOrders(supabase, userId))
    } catch (error) {
      console.error('Error loading orders:', error)
      setError('No se pudieron cargar tus pedidos. Intenta nuevamente en unos segundos.')
    } finally {
      setLoading(false)
    }
  }

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando tus pedidos..." />
  }

  const activeOrders = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length
  const completedOrders = orders.length - activeOrders

  return (
    <div className="menu-stage">
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-[28px] border border-[#ead2bb] bg-[#fffaf2] p-6 shadow-[0_18px_45px_rgba(49,24,10,0.1)] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.35em] text-primary">
                Seguimiento
              </p>
              <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground sm:text-5xl">
                Mis pedidos
              </h1>
              <p className="mt-4 max-w-2xl text-base font-semibold text-muted-foreground">
                Revisa el estado de tus ordenes recientes y vuelve a pedir desde el menu cuando quieras.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <div className="rounded-xl bg-[#1f6b36] p-3 text-white">
                <p className="text-xs font-black uppercase text-white/65">Total</p>
                <p className="mt-1 text-2xl font-black">{orders.length}</p>
              </div>
              <div className="rounded-xl bg-[#fff4d7] p-3">
                <p className="text-xs font-black uppercase text-[#7b5b45]">Activos</p>
                <p className="mt-1 text-2xl font-black text-foreground">{activeOrders}</p>
              </div>
              <div className="rounded-xl bg-[#f4f0e9] p-3">
                <p className="text-xs font-black uppercase text-[#7b5b45]">Cerrados</p>
                <p className="mt-1 text-2xl font-black text-foreground">{completedOrders}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}

          {!error && orders.length > 0 ? (
            <div className="grid gap-4">
              {orders.map((order) => {
                const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
                const Icon = config.icon
                const shortOrderId = order.id.slice(0, 8).toUpperCase()

                return (
                  <Card
                    key={order.id}
                    className="overflow-hidden rounded-[24px] border-[#ead2bb] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_45px_rgba(49,24,10,0.12)]"
                  >
                    <CardContent className="p-0">
                      <div className="grid gap-0 md:grid-cols-[1fr_230px]">
                        <div className="p-5 sm:p-6">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="mb-3 flex flex-wrap items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff4d7] text-primary">
                                  <ReceiptText className="h-6 w-6" />
                                </div>
                                <div>
                                  <p className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">
                                    Pedido
                                  </p>
                                  <h3 className="font-mono text-xl font-black text-foreground">
                                    #{shortOrderId}
                                  </h3>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Badge className={`gap-1 rounded-full border px-3 py-1 font-black ${config.tone}`}>
                                  <Icon className="h-3.5 w-3.5" />
                                  {config.label}
                                </Badge>
                                <Badge variant="outline" className="rounded-full px-3 py-1 font-bold">
                                  {new Date(order.created_at).toLocaleDateString('es-PE')}
                                </Badge>
                              </div>
                              {order.estimated_delivery_time && (
                                <p className="mt-3 text-sm font-semibold text-muted-foreground">
                                  Entrega estimada:{' '}
                                  {new Date(order.estimated_delivery_time).toLocaleString('es-PE')}
                                </p>
                              )}
                            </div>

                            <div className="sm:text-right">
                              <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
                                Total
                              </p>
                              <p className="mt-1 text-3xl font-black text-primary">
                                S/. {order.total.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 border-t border-[#ead2bb] bg-[#fffaf2] p-5 md:flex-col md:items-stretch md:justify-center md:border-l md:border-t-0">
                          <div className="hidden text-sm font-semibold text-muted-foreground md:block">
                            Mantente al tanto del avance de tu pedido desde el detalle.
                          </div>
                          <Button asChild className="commerce-cta-green h-12 rounded-xl">
                            <Link href={`/order-details/${order.id}`}>
                              Ver detalle
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            !error && (
              <ClientEmptyState
                icon={<ShoppingBag />}
                title="No tienes pedidos aun"
                description="Explora el menu y haz tu primer pedido cuando estes listo."
                actionLabel="Ir al menu"
                actionHref="/menu"
              />
            )
          )}
        </div>
      </section>
    </div>
  )
}
