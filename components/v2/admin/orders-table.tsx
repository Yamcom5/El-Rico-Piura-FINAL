'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { OrderStatusBadge, statusLabel } from '@/components/v2/order-status-badge'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'
import type { AdminOrderV2 } from '@/lib/v2/admin'

const PAGE_SIZE = 8
const STATUS_OPTIONS = ['all', 'pending', 'confirmed', 'preparing', 'in_transit', 'delivered', 'cancelled']

export function AdminOrdersTable({ orders }: { orders: AdminOrderV2[] }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null

    return orders.filter((order) => {
      const orderTime = new Date(order.created_at).getTime()
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter
      const matchesSearch = !term || order.id.toLowerCase().includes(term) || order.user_id.toLowerCase().includes(term)
      const matchesFrom = fromTime === null || orderTime >= fromTime
      const matchesTo = toTime === null || orderTime <= toTime
      return matchesStatus && matchesSearch && matchesFrom && matchesTo
    })
  }, [orders, statusFilter, search, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div>
      <div className="grid gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-4 sm:grid-cols-[1fr_180px_160px_160px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Orden o usuario"
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value)
            setPage(1)
          }}
          className="h-11 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status === 'all' ? 'Todos los estados' : statusLabel(status)}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => {
            setDateFrom(event.target.value)
            setPage(1)
          }}
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => {
            setDateTo(event.target.value)
            setPage(1)
          }}
        />
      </div>

      <div className="mt-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-c)] p-4">
          <p className="font-bold text-[var(--ink)]">{filtered.length} órdenes encontradas</p>
          <p className="text-sm text-[var(--muted)]">Total: {orders.length}</p>
        </div>

        {visible.length > 0 ? (
          <div className="divide-y divide-[var(--border-c)]">
            {visible.map((order) => (
              <Link
                key={order.id}
                href={`/v2/admin/orders/${order.id}`}
                className="grid gap-3 p-4 transition hover:bg-[var(--surface-2)] sm:grid-cols-[1fr_170px_120px_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[var(--ink)]">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="truncate text-xs text-[var(--muted)]">Usuario {order.user_id}</p>
                </div>
                <p className="text-sm text-[var(--muted)]">{new Date(order.created_at).toLocaleString('es-PE')}</p>
                <p className="font-bold text-[var(--brand-ink)]">S/ {order.total.toFixed(2)}</p>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <OrderStatusBadge status={order.status} />
                  <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="p-10 text-center text-[var(--muted)]">No hay órdenes con esos filtros.</p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-c)] p-4">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-[var(--muted)]">
            Página {page} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
