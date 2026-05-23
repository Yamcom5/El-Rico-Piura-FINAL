'use client'

import { useEffect, useMemo, useState } from 'react'
import { AdminDataTable } from '@/components/admin/admin-data-table'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFilters } from '@/components/admin/admin-filters'
import { AdminPagination } from '@/components/admin/admin-pagination'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { getAdminCustomers, type AdminCustomer } from '@/lib/admin-data'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Search } from 'lucide-react'

const PAGE_SIZE = 8

const CUSTOMER_COLUMNS = [
  { key: 'name', label: 'Nombre' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'created_at', label: 'Registro' },
  { key: 'last_sign_in_at', label: 'Último acceso' },
]

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [searchTerm])

  const loadCustomers = async () => {
    setError('')

    try {
      const supabase = createClient()
      setCustomers(await getAdminCustomers(supabase))
    } catch (error) {
      console.error('Error loading customers:', error)
      setError('No se pudieron cargar los clientes.')
    } finally {
      setLoading(false)
    }
  }

  const filteredCustomers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    if (!normalizedSearch) return customers

    return customers.filter((customer) => {
      const fullName = `${customer.first_name || ''} ${customer.last_name || ''}`.toLowerCase()

      return (
        fullName.includes(normalizedSearch) ||
        (customer.email || '').toLowerCase().includes(normalizedSearch) ||
        (customer.phone || '').toLowerCase().includes(normalizedSearch) ||
        customer.id.toLowerCase().includes(normalizedSearch)
      )
    })
  }, [customers, searchTerm])

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE))
  const visibleCustomers = filteredCustomers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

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
        <h1 className="text-3xl font-bold text-foreground">Clientes</h1>
        <p className="mt-1 text-muted-foreground">Gestión de clientes registrados</p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <AdminFilters columns="lg:grid-cols-[1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por nombre, email, teléfono o ID"
            className="pl-9"
            aria-label="Buscar clientes"
          />
        </div>
      </AdminFilters>

      <Card>
        <CardHeader>
          <CardTitle>
            Clientes registrados ({filteredCustomers.length} de {customers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AdminDataTable
            columns={CUSTOMER_COLUMNS}
            data={visibleCustomers}
            getRowKey={(customer) => customer.id}
            emptyState={<AdminEmptyState title="No hay clientes con esos filtros" />}
            renderCell={(customer, columnKey) => {
              const fullName = [customer.first_name, customer.last_name].filter(Boolean).join(' ')

              if (columnKey === 'name') return fullName || 'Cliente sin nombre'
              if (columnKey === 'email') return customer.email || '-'
              if (columnKey === 'phone') return customer.phone || '-'
              if (columnKey === 'created_at') {
                return customer.created_at
                  ? new Date(customer.created_at).toLocaleDateString('es-PE')
                  : '-'
              }
              if (columnKey === 'last_sign_in_at') {
                return customer.last_sign_in_at
                  ? new Date(customer.last_sign_in_at).toLocaleDateString('es-PE')
                  : 'Sin acceso'
              }

              return '-'
            }}
          />

          <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </CardContent>
      </Card>
    </div>
  )
}
