'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFilters } from '@/components/admin/admin-filters'
import { AdminPagination } from '@/components/admin/admin-pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getAdminOrders, type AdminOrder } from '@/lib/admin-data'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react'

const PAGE_SIZE = 8

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'pending', label: 'Pendiente' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'preparing', label: 'En preparacion' },
  { value: 'in_transit', label: 'En camino' },
  { value: 'delivered', label: 'Entregado' },
  { value: 'cancelled', label: 'Cancelado' },
]

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string; icon: typeof Package; dot: string }
> = {
  pending: {
    label: 'Pendiente',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
    dot: 'bg-amber-500',
  },
  confirmed: {
    label: 'Confirmado',
    className: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: CheckCircle2,
    dot: 'bg-blue-500',
  },
  preparing: {
    label: 'En preparacion',
    className: 'border-orange-200 bg-orange-50 text-orange-800',
    icon: Package,
    dot: 'bg-orange-500',
  },
  in_transit: {
    label: 'En camino',
    className: 'border-violet-200 bg-violet-50 text-violet-800',
    icon: Truck,
    dot: 'bg-violet-500',
  },
  delivered: {
    label: 'Entregado',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
    dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'border-red-200 bg-red-50 text-red-800',
    icon: XCircle,
    dot: 'bg-red-500',
  },
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    loadOrders()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [statusFilter, searchTerm, dateFrom, dateTo])

  const loadOrders = async () => {
    try {
      const supabase = createClient()
      setOrders(await getAdminOrders(supabase))
    } catch (error) {
      console.error('Error loading orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null

    return orders.filter((order) => {
      const orderTime = new Date(order.created_at).getTime()
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter
      const matchesSearch =
        !normalizedSearch ||
        order.id.toLowerCase().includes(normalizedSearch) ||
        order.user_id.toLowerCase().includes(normalizedSearch)
      const matchesFrom = fromTime === null || orderTime >= fromTime
      const matchesTo = toTime === null || orderTime <= toTime

      return matchesStatus && matchesSearch && matchesFrom && matchesTo
    })
  }, [orders, statusFilter, searchTerm, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const visibleOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const activeOrders = orders.filter((order) =>
    ['pending', 'confirmed', 'preparing', 'in_transit'].includes(order.status),
  ).length
  const todayOrders = orders.filter((order) => {
    const created = new Date(order.created_at)
    const today = new Date()
    return created.toDateString() === today.toDateString()
  }).length
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0)

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">Cargando ordenes...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border bg-card shadow-sm">
        <div className="grid gap-0 lg:grid-cols-[1fr_360px]">
          <div className="p-6 sm:p-8">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-primary">
              Operacion
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
                  Ordenes
                </h1>
                <p className="mt-2 max-w-2xl text-sm font-medium text-muted-foreground">
                  Supervisa pedidos, filtra por estado y entra al detalle para actualizar el flujo.
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 border-t bg-muted/30 lg:border-l lg:border-t-0">
            <div className="p-4 sm:p-5">
              <p className="text-xs font-black uppercase text-muted-foreground">Hoy</p>
              <p className="mt-2 text-3xl font-black text-foreground">{todayOrders}</p>
            </div>
            <div className="border-x p-4 sm:p-5">
              <p className="text-xs font-black uppercase text-muted-foreground">Activas</p>
              <p className="mt-2 text-3xl font-black text-primary">{activeOrders}</p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs font-black uppercase text-muted-foreground">Ventas</p>
              <p className="mt-2 text-xl font-black text-foreground">S/. {totalRevenue.toFixed(0)}</p>
            </div>
          </div>
        </div>
      </section>

      <AdminFilters columns="lg:grid-cols-[1fr_190px_165px_165px]" title="Buscar y filtrar">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Orden o usuario"
            className="h-11 pl-9 font-semibold"
            aria-label="Buscar ordenes"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="h-11 rounded-lg border bg-background px-3 text-sm font-semibold text-foreground"
          aria-label="Filtrar por estado"
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
          className="h-11 font-semibold"
          aria-label="Fecha inicial"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          className="h-11 font-semibold"
          aria-label="Fecha final"
        />
      </AdminFilters>

      <Card className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <CardHeader className="border-b bg-muted/20">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-black">
              {filteredOrders.length} ordenes encontradas
            </CardTitle>
            <p className="text-sm font-semibold text-muted-foreground">
              Total general: {orders.length}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {visibleOrders.length > 0 ? (
            <div className="divide-y">
              {visibleOrders.map((order) => {
                const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
                const StatusIcon = status.icon
                const shortId = order.id.slice(0, 8).toUpperCase()

                return (
                  <div
                    key={order.id}
                    className="grid gap-4 p-4 transition-colors hover:bg-muted/25 sm:p-5 lg:grid-cols-[1.1fr_170px_160px_120px]"
                  >
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <ShoppingBag className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-lg font-black text-foreground">#{shortId}</p>
                        <p className="truncate text-xs font-semibold text-muted-foreground">
                          Usuario {order.user_id}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-black uppercase text-muted-foreground">Fecha</p>
                      <p className="mt-1 text-sm font-bold text-foreground">
                        {new Date(order.created_at).toLocaleDateString('es-PE')}
                      </p>
                      <p className="text-xs font-semibold text-muted-foreground">
                        {new Date(order.created_at).toLocaleTimeString('es-PE')}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-black uppercase text-muted-foreground">Total</p>
                      <p className="mt-1 text-2xl font-black text-primary">
                        S/. {order.total.toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-end">
                      <Badge className={`gap-1 rounded-full border px-3 py-1 font-black ${status.className}`}>
                        <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                        <StatusIcon className="h-3.5 w-3.5" />
                        {status.label}
                      </Badge>
                      <Button asChild size="sm" className="h-10 rounded-xl font-black">
                        <Link href={`/admin/orders/${order.id}`} aria-label={`Ver orden ${shortId}`}>
                          Ver
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="p-6">
              <AdminEmptyState title="No hay ordenes con esos filtros" />
            </div>
          )}

          <div className="border-t p-4">
            <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
