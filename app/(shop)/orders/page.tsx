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
import { CheckCircle, Clock, Package, Truck } from 'lucide-react'

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Package }> = {
  pending: {
    label: 'Pendiente',
    color: 'bg-yellow-100 text-yellow-800',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmado',
    color: 'bg-blue-100 text-blue-800',
    icon: CheckCircle,
  },
  preparing: {
    label: 'En preparación',
    color: 'bg-orange-100 text-orange-800',
    icon: Package,
  },
  in_transit: {
    label: 'En camino',
    color: 'bg-purple-100 text-purple-800',
    icon: Truck,
  },
  delivered: {
    label: 'Entregado',
    color: 'bg-green-100 text-green-800',
    icon: CheckCircle,
  },
  cancelled: {
    label: 'Cancelado',
    color: 'bg-red-100 text-red-800',
    icon: Package,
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Mis pedidos</h1>
        <p className="mt-2 text-muted-foreground">Seguimiento de tus pedidos recientes.</p>
      </div>

      {error && <ClientAlert variant="error">{error}</ClientAlert>}

      {!error && orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => {
            const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
            const Icon = config.icon

            return (
              <Card key={order.id} className="transition-shadow hover:shadow-md">
                <CardContent className="pt-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <h3 className="font-mono text-lg font-semibold text-foreground">
                          Pedido #{order.id.slice(0, 8).toUpperCase()}
                        </h3>
                        <Badge className={config.color}>
                          <Icon className="mr-1 h-3 w-3" />
                          {config.label}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>Fecha: {new Date(order.created_at).toLocaleDateString('es-PE')}</p>
                        {order.estimated_delivery_time && (
                          <p>
                            Entrega estimada:{' '}
                            {new Date(order.estimated_delivery_time).toLocaleDateString('es-PE')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div>
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="text-2xl font-bold text-primary">
                          S/. {order.total.toFixed(2)}
                        </p>
                      </div>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/order-details/${order.id}`}>Ver detalles</Link>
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
            icon={<Package />}
            title="No tienes pedidos aún"
            description="Explora el catálogo y haz tu primer pedido cuando estés listo."
            actionLabel="Ir al catálogo"
            actionHref="/shop"
          />
        )
      )}
    </div>
  )
}
