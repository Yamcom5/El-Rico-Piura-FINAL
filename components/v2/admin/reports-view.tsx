'use client'

import { useMemo, useState } from 'react'
import { DollarSign, Package, TrendingUp, Users } from 'lucide-react'
import { Input } from '@/components/v2/ui/input'
import { StatCard } from '@/components/v2/admin/stat-card'
import type { AdminReportExtraSaleV2, AdminReportOrderV2 } from '@/lib/v2/admin'

export function ReportsView({
  orders,
  extras,
  totalCustomers,
}: {
  orders: AdminReportOrderV2[]
  extras: AdminReportExtraSaleV2[]
  totalCustomers: number
}) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const report = useMemo(() => {
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null
    const filteredOrders = orders.filter((order) => {
      const orderTime = new Date(order.created_at).getTime()
      return (fromTime === null || orderTime >= fromTime) && (toTime === null || orderTime <= toTime)
    })

    const totalRevenue = filteredOrders.reduce((sum, order) => sum + (order.total || 0), 0)
    const grossRevenue = filteredOrders.reduce((sum, order) => sum + (order.subtotal || 0), 0)
    const totalDiscounts = filteredOrders.reduce((sum, order) => sum + (order.discount || 0), 0)
    const deliveryRevenue = filteredOrders.reduce((sum, order) => sum + (order.delivery_fee || 0), 0)
    const totalOrders = filteredOrders.length
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

    const extrasByName: Record<string, { quantity: number; revenue: number }> = {}
    for (const extra of extras) {
      const current = extrasByName[extra.name] || { quantity: 0, revenue: 0 }
      current.quantity += extra.quantity || 0
      current.revenue += (extra.price_at_purchase || 0) * (extra.quantity || 0)
      extrasByName[extra.name] = current
    }
    const topExtras = Object.entries(extrasByName)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)

    const monthlyData: Record<string, number> = {}
    for (const order of filteredOrders) {
      const month = new Date(order.created_at).toLocaleString('es-PE', { month: 'long', year: 'numeric' })
      monthlyData[month] = (monthlyData[month] || 0) + (order.total || 0)
    }

    return {
      totalRevenue,
      grossRevenue,
      totalDiscounts,
      deliveryRevenue,
      totalOrders,
      averageOrderValue,
      topExtras,
      monthlyRevenue: Object.entries(monthlyData).map(([month, revenue]) => ({ month, revenue })),
    }
  }, [orders, extras, dateFrom, dateTo])

  return (
    <div className="space-y-6">
      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">Rango de fechas</h2>
        <div className="grid gap-3 sm:grid-cols-[180px_180px]">
          <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} aria-label="Fecha inicial" />
          <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} aria-label="Fecha final" />
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Las métricas se calculan sobre {report.totalOrders} órdenes del periodo seleccionado.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Ingresos totales" value={`S/ ${report.totalRevenue.toFixed(2)}`} icon={DollarSign} />
        <StatCard label="Órdenes totales" value={report.totalOrders} icon={Package} />
        <StatCard label="Ticket promedio" value={`S/ ${report.averageOrderValue.toFixed(2)}`} icon={TrendingUp} />
        <StatCard label="Clientes" value={totalCustomers} icon={Users} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <p className="text-sm font-bold text-[var(--ink)]">Venta bruta</p>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">S/ {report.grossRevenue.toFixed(2)}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Productos y extras antes de descuentos.</p>
        </div>
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <p className="text-sm font-bold text-[var(--ink)]">Descuentos aplicados</p>
          <p className="mt-2 text-2xl font-bold text-[var(--status-delivered)]">S/ {report.totalDiscounts.toFixed(2)}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Monto descontado en pedidos.</p>
        </div>
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <p className="text-sm font-bold text-[var(--ink)]">Ingresos por envío</p>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">S/ {report.deliveryRevenue.toFixed(2)}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Cobros de delivery del periodo.</p>
        </div>
      </div>

      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">Ingresos por mes</h2>
        {report.monthlyRevenue.length > 0 ? (
          <div className="space-y-2">
            {report.monthlyRevenue.map((month) => (
              <div key={month.month} className="flex items-center justify-between text-sm">
                <span className="capitalize text-[var(--ink)]">{month.month}</span>
                <span className="font-bold text-[var(--brand-ink)]">S/ {month.revenue.toFixed(2)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">Sin datos disponibles.</p>
        )}
      </div>

      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">Extras vendidos</h2>
        {report.topExtras.length > 0 ? (
          <div className="space-y-2">
            {report.topExtras.map((extra) => (
              <div key={extra.name} className="flex items-center justify-between gap-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] p-3 text-sm">
                <div>
                  <p className="font-bold text-[var(--ink)]">{extra.name}</p>
                  <p className="text-[var(--muted)]">{extra.quantity} unidades vendidas</p>
                </div>
                <span className="font-bold text-[var(--brand-ink)]">S/ {extra.revenue.toFixed(2)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">Sin extras vendidos.</p>
        )}
      </div>
    </div>
  )
}
