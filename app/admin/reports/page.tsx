'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  getAdminReportData,
  type AdminReportExtraSale,
  type AdminReportOrder,
} from '@/lib/admin-data'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { DollarSign, Loader2, Package, TrendingUp, Users } from 'lucide-react'

interface ReportData {
  totalRevenue: number
  grossRevenue: number
  totalDiscounts: number
  deliveryRevenue: number
  extrasRevenue: number
  averageOrderValue: number
  totalOrders: number
  totalCustomers: number
  topExtras: Array<{
    name: string
    quantity: number
    revenue: number
  }>
  monthlyRevenue: Array<{
    month: string
    revenue: number
  }>
}

export default function ReportsPage() {
  const [orders, setOrders] = useState<AdminReportOrder[]>([])
  const [extras, setExtras] = useState<AdminReportExtraSale[]>([])
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async () => {
    try {
      const supabase = createClient()
      const reportData = await getAdminReportData(supabase)

      setOrders(reportData.orders)
      setExtras(reportData.extras)
      setTotalCustomers(reportData.totalCustomers)
    } catch (error) {
      console.error('Error loading reports:', error)
    } finally {
      setLoading(false)
    }
  }

  const reports = useMemo<ReportData>(() => {
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null
    const filteredOrders = orders.filter((order) => {
      const orderTime = new Date(order.created_at).getTime()
      const matchesFrom = fromTime === null || orderTime >= fromTime
      const matchesTo = toTime === null || orderTime <= toTime

      return matchesFrom && matchesTo
    })

    const totalRevenue = filteredOrders.reduce((sum, order) => sum + (order.total || 0), 0)
    const grossRevenue = filteredOrders.reduce((sum, order) => sum + (order.subtotal || 0), 0)
    const totalDiscounts = filteredOrders.reduce((sum, order) => sum + (order.discount || 0), 0)
    const deliveryRevenue = filteredOrders.reduce((sum, order) => sum + (order.delivery_fee || 0), 0)
    const extrasByName: Record<string, { quantity: number; revenue: number }> = {}

    extras.forEach((extra) => {
      const current = extrasByName[extra.name] || { quantity: 0, revenue: 0 }
      current.quantity += extra.quantity || 0
      current.revenue += (extra.price_at_purchase || 0) * (extra.quantity || 0)
      extrasByName[extra.name] = current
    })

    const topExtras = Object.entries(extrasByName)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)
    const extrasRevenue = topExtras.reduce((sum, extra) => sum + extra.revenue, 0)
    const totalOrders = filteredOrders.length
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
    const monthlyData: Record<string, number> = {}

    filteredOrders.forEach((order) => {
      const month = new Date(order.created_at).toLocaleString('es-PE', {
        month: 'long',
        year: 'numeric',
      })
      monthlyData[month] = (monthlyData[month] || 0) + (order.total || 0)
    })

    return {
      totalRevenue,
      grossRevenue,
      totalDiscounts,
      deliveryRevenue,
      extrasRevenue,
      averageOrderValue,
      totalOrders,
      totalCustomers,
      topExtras,
      monthlyRevenue: Object.entries(monthlyData).map(([month, revenue]) => ({
        month,
        revenue,
      })),
    }
  }, [orders, extras, totalCustomers, dateFrom, dateTo])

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
        <h1 className="text-3xl font-bold text-foreground">Reportes</h1>
        <p className="mt-1 text-muted-foreground">Análisis y estadísticas del negocio</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rango de fechas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-[180px_180px]">
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              aria-label="Fecha inicial del reporte"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              aria-label="Fecha final del reporte"
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Las métricas se calculan sobre {reports.totalOrders} órdenes del periodo seleccionado.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-accent" />
              Ingresos Totales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">
              S/. {reports.totalRevenue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Órdenes Totales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">{reports.totalOrders}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-secondary" />
              Ticket Promedio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">
              S/. {reports.averageOrderValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-chart-3" />
              Clientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">{reports.totalCustomers}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Venta bruta</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">S/. {reports.grossRevenue.toFixed(2)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Productos y extras antes de descuentos.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Descuentos aplicados</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-700">S/. {reports.totalDiscounts.toFixed(2)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Monto descontado en pedidos.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Ingresos por envio</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">S/. {reports.deliveryRevenue.toFixed(2)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Cobros de delivery del periodo.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ingresos por Mes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {reports.monthlyRevenue.length > 0 ? (
              reports.monthlyRevenue.map((month) => (
                <div key={month.month} className="flex items-center justify-between">
                  <span className="text-foreground capitalize">{month.month}</span>
                  <span className="font-bold text-primary">S/. {month.revenue.toFixed(2)}</span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">Sin datos disponibles</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Extras vendidos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {reports.topExtras.length > 0 ? (
              reports.topExtras.map((extra) => (
                <div key={extra.name} className="flex items-center justify-between gap-4 rounded-lg border p-3">
                  <div>
                    <p className="font-medium text-foreground">{extra.name}</p>
                    <p className="text-sm text-muted-foreground">{extra.quantity} unidades vendidas</p>
                  </div>
                  <span className="font-bold text-primary">S/. {extra.revenue.toFixed(2)}</span>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">Sin extras vendidos.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
