import Link from 'next/link'
import { ArrowRight, BarChart3, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getAdminDashboardStats } from '@/lib/v2/admin'
import { StatCard } from '@/components/v2/admin/stat-card'
import { OrderStatusBadge } from '@/components/v2/order-status-badge'
import { Button } from '@/components/v2/ui/button'

export default async function V2AdminDashboardPage() {
  const supabase = await createClient()
  const stats = await getAdminDashboardStats(supabase)

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
        <div className="grid lg:grid-cols-[1fr_320px]">
          <div className="p-6 sm:p-8">
            <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">
              Panel administrativo
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl">Dashboard</h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--muted)]">
              Vista rápida de pedidos, ventas, clientes y catálogo.
            </p>
          </div>
          <div className="border-t border-[var(--border-c)] bg-[var(--brand-deep)] p-6 text-white lg:border-l lg:border-t-0">
            <p className="text-xs font-bold uppercase tracking-wide text-white/60">Ventas acumuladas</p>
            <p className="mt-2 text-3xl font-bold">S/ {stats.totalRevenue.toFixed(2)}</p>
            <Button asChild className="mt-5">
              <Link href="/v2/admin/orders">
                Ver órdenes
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Órdenes" value={stats.totalOrders} detail="Pedidos registrados" icon={ShoppingCart} />
        <StatCard
          label="Ingresos"
          value={`S/ ${stats.totalRevenue.toFixed(2)}`}
          detail="Ventas acumuladas"
          icon={TrendingUp}
        />
        <StatCard label="Clientes" value={stats.totalCustomers} detail="Cuentas cliente" icon={Users} />
        <StatCard label="Productos" value={stats.totalProducts} detail="Catálogo activo" icon={Package} />
      </div>

      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-c)] p-5">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            <BarChart3 className="h-4 w-4 text-[var(--brand)]" />
            Órdenes recientes
          </h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/v2/admin/orders">Ver todas</Link>
          </Button>
        </div>
        {stats.recentOrders.length > 0 ? (
          <div className="divide-y divide-[var(--border-c)]">
            {stats.recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/v2/admin/orders/${order.id}`}
                className="grid gap-3 p-4 transition hover:bg-[var(--surface-2)] sm:grid-cols-[1fr_170px_140px] sm:items-center"
              >
                <div>
                  <p className="font-mono font-bold text-[var(--ink)]">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm text-[var(--muted)]">{new Date(order.created_at).toLocaleString('es-PE')}</p>
                </div>
                <p className="font-bold text-[var(--brand-ink)]">S/ {order.total.toFixed(2)}</p>
                <OrderStatusBadge status={order.status} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="p-10 text-center text-[var(--muted)]">No hay órdenes aún</p>
        )}
      </div>
    </div>
  )
}
