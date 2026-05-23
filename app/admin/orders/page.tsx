'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AdminDataTable } from '@/components/admin/admin-data-table'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFilters } from '@/components/admin/admin-filters'
import { AdminPagination } from '@/components/admin/admin-pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getAdminOrders, type AdminOrder } from '@/lib/admin-data'
import { createClient } from '@/lib/supabase/client'
import { Eye, Loader2, Search } from 'lucide-react'

const PAGE_SIZE = 8

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'pending', label: 'Pendiente' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'preparing', label: 'En preparación' },
  { value: 'in_transit', label: 'En camino' },
  { value: 'delivered', label: 'Entregado' },
  { value: 'cancelled', label: 'Cancelado' },
]

const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  STATUS_OPTIONS.filter((status) => status.value !== 'all').map((status) => [
    status.value,
    status.label,
  ]),
)

const ORDER_COLUMNS = [
  { key: 'order', label: 'Orden' },
  { key: 'date', label: 'Fecha' },
  { key: 'total', label: 'Total' },
  { key: 'status', label: 'Estado' },
  { key: 'action', label: 'Acción', align: 'right' as const },
]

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

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Órdenes</h1>
        <p className="mt-1 text-muted-foreground">Gestión de órdenes de clientes</p>
      </div>

      <AdminFilters columns="lg:grid-cols-[1fr_180px_160px_160px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por orden o usuario"
            className="pl-9"
            aria-label="Buscar órdenes"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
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
          aria-label="Fecha inicial"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          aria-label="Fecha final"
        />
      </AdminFilters>

      <Card>
        <CardHeader>
          <CardTitle>
            Órdenes ({filteredOrders.length} de {orders.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AdminDataTable
            columns={ORDER_COLUMNS}
            data={visibleOrders}
            getRowKey={(order) => order.id}
            emptyState={<AdminEmptyState title="No hay órdenes con esos filtros" />}
            renderCell={(order, columnKey) => {
              if (columnKey === 'order') return `#${order.id.slice(0, 8)}`
              if (columnKey === 'date') {
                return new Date(order.created_at).toLocaleDateString('es-PE')
              }
              if (columnKey === 'total') {
                return <span className="font-bold text-primary">S/. {order.total.toFixed(2)}</span>
              }
              if (columnKey === 'status') return STATUS_LABELS[order.status] || order.status

              return (
                <Button size="sm" variant="outline" asChild>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    aria-label={`Ver orden ${order.id.slice(0, 8)}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                </Button>
              )
            }}
          />

          <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </CardContent>
      </Card>
    </div>
  )
}
