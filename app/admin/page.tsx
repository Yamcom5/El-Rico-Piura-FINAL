'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart3, Loader2, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react'

interface DashboardStats {
  totalOrders: number
  totalRevenue: number
  totalCustomers: number
  totalProducts: number
  recentOrders: Array<{
    id: string
    total: number
    status: string
    created_at: string
  }>
}

interface DashboardOrder {
  id: string
  total: number | null
  status: string
  created_at: string
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const supabase = createClient()

      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*, payments(*)')

      if (ordersError) throw ordersError

      const { data: customersData, error: customersError } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'cliente')

      if (customersError) throw customersError

      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('id')

      if (productsError) throw productsError

      const orders = (ordersData || []) as DashboardOrder[]
      const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0)
      const recentOrders = orders
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5)
        .map((order) => ({
          id: order.id,
          total: order.total || 0,
          status: order.status,
          created_at: order.created_at,
        }))

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        totalCustomers: customersData?.length || 0,
        totalProducts: productsData?.length || 0,
        recentOrders,
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const cards = [
    {
      label: 'Ordenes totales',
      value: stats?.totalOrders || 0,
      detail: 'Todos los pedidos',
      icon: ShoppingCart,
      tone: 'text-primary',
    },
    {
      label: 'Ingresos totales',
      value: `S/. ${(stats?.totalRevenue || 0).toFixed(2)}`,
      detail: 'Ingresos generados',
      icon: TrendingUp,
      tone: 'text-accent',
    },
    {
      label: 'Clientes',
      value: stats?.totalCustomers || 0,
      detail: 'Clientes registrados',
      icon: Users,
      tone: 'text-chart-3',
    },
    {
      label: 'Productos',
      value: stats?.totalProducts || 0,
      detail: 'Productos en catálogo',
      icon: Package,
      tone: 'text-chart-4',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="warm-band rounded-2xl border p-6 text-white shadow-lg shadow-primary/10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-100">Panel administrativo</p>
        <h1 className="mt-2 text-3xl font-black">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-white/80">Vista rapida de pedidos, clientes y productos del negocio.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="border-primary/15">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-black">
                  <Icon className={`h-5 w-5 ${card.tone}`} />
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-black text-foreground">{card.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{card.detail}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="border-primary/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-black">
            <BarChart3 className="h-5 w-5 text-primary" />
            Ordenes recientes
          </CardTitle>
          <CardDescription>Ultimos 5 pedidos realizados</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats?.recentOrders && stats.recentOrders.length > 0 ? (
              stats.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between rounded-xl border bg-card/70 p-4"
                >
                  <div>
                    <p className="font-black text-foreground">
                      Pedido #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString('es-PE')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-primary">S/. {order.total.toFixed(2)}</p>
                    <p className="text-xs capitalize text-muted-foreground">{order.status}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-4 text-center text-muted-foreground">No hay órdenes aún</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
