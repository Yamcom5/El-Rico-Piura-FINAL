'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight, BarChart3, Loader2, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react'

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

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'Preparacion',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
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
      <div className="flex min-h-[360px] items-center justify-center">
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">Cargando dashboard...</p>
        </div>
      </div>
    )
  }

  const cards = [
    {
      label: 'Ordenes',
      value: stats?.totalOrders || 0,
      detail: 'Pedidos registrados',
      icon: ShoppingCart,
    },
    {
      label: 'Ingresos',
      value: `S/. ${(stats?.totalRevenue || 0).toFixed(2)}`,
      detail: 'Ventas acumuladas',
      icon: TrendingUp,
    },
    {
      label: 'Clientes',
      value: stats?.totalCustomers || 0,
      detail: 'Cuentas cliente',
      icon: Users,
    },
    {
      label: 'Productos',
      value: stats?.totalProducts || 0,
      detail: 'Catalogo activo',
      icon: Package,
    },
  ]

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
        <div className="grid lg:grid-cols-[1fr_340px]">
          <div className="p-6 sm:p-8">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-primary">
              Panel administrativo
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-sm font-semibold text-muted-foreground">
              Vista rapida de pedidos, ventas, clientes y catalogo para operar el restaurante.
            </p>
          </div>
          <div className="border-t bg-[#1f6b36] p-6 text-white lg:border-l lg:border-t-0">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-white/60">
              Ventas acumuladas
            </p>
            <p className="mt-3 text-4xl font-black">S/. {(stats?.totalRevenue || 0).toFixed(2)}</p>
            <Button asChild className="mt-6 h-11 rounded-xl bg-[#c8f000] font-black text-[#1f2b12] hover:bg-[#d7ff24]">
              <Link href="/admin/orders">
                Ver ordenes
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="overflow-hidden rounded-2xl shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase text-muted-foreground">{card.label}</p>
                    <p className="mt-2 text-3xl font-black text-foreground">{card.value}</p>
                    <p className="mt-1 text-xs font-semibold text-muted-foreground">{card.detail}</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="overflow-hidden rounded-2xl shadow-sm">
        <CardHeader className="border-b bg-muted/20">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2 text-xl font-black">
              <BarChart3 className="h-5 w-5 text-primary" />
              Ordenes recientes
            </CardTitle>
            <Button asChild variant="outline" className="hidden rounded-xl font-black sm:inline-flex">
              <Link href="/admin/orders">Ver todas</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {stats?.recentOrders && stats.recentOrders.length > 0 ? (
            <div className="divide-y">
              {stats.recentOrders.map((order) => (
                <div key={order.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_120px_120px] sm:items-center">
                  <div>
                    <p className="font-mono text-lg font-black text-foreground">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-sm font-semibold text-muted-foreground">
                      {new Date(order.created_at).toLocaleString('es-PE')}
                    </p>
                  </div>
                  <p className="font-black text-primary">S/. {order.total.toFixed(2)}</p>
                  <p className="rounded-full border bg-muted/30 px-3 py-1 text-center text-xs font-black">
                    {STATUS_LABELS[order.status] || order.status}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center font-semibold text-muted-foreground">No hay ordenes aun</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
