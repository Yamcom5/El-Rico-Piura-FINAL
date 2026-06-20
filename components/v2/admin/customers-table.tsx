'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'
import type { AdminCustomerV2 } from '@/lib/v2/admin'

const PAGE_SIZE = 8

export function CustomersTable({ customers }: { customers: AdminCustomerV2[] }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return customers
    return customers.filter((customer) => {
      const fullName = `${customer.first_name || ''} ${customer.last_name || ''}`.toLowerCase()
      return (
        fullName.includes(term) ||
        (customer.email || '').toLowerCase().includes(term) ||
        (customer.phone || '').toLowerCase().includes(term) ||
        customer.id.toLowerCase().includes(term)
      )
    })
  }, [customers, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="space-y-4">
      <div className="relative rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-4">
        <Search className="pointer-events-none absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Buscar por nombre, email, teléfono o ID"
          className="pl-9"
        />
      </div>

      <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
        <div className="border-b border-[var(--border-c)] p-4">
          <p className="font-bold text-[var(--ink)]">
            {filtered.length} de {customers.length} clientes
          </p>
        </div>

        {visible.length === 0 ? (
          <p className="p-10 text-center text-[var(--muted)]">No hay clientes con esos filtros.</p>
        ) : (
          <div className="divide-y divide-[var(--border-c)]">
            {visible.map((customer) => {
              const fullName = [customer.first_name, customer.last_name].filter(Boolean).join(' ')
              return (
                <div key={customer.id} className="grid gap-2 p-4 sm:grid-cols-[1.2fr_1.4fr_1fr_120px_120px] sm:items-center">
                  <p className="font-bold text-[var(--ink)]">{fullName || 'Cliente sin nombre'}</p>
                  <p className="truncate text-sm text-[var(--muted)]">{customer.email || '-'}</p>
                  <p className="text-sm text-[var(--muted)]">{customer.phone || '-'}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {customer.created_at ? new Date(customer.created_at).toLocaleDateString('es-PE') : '-'}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {customer.last_sign_in_at ? new Date(customer.last_sign_in_at).toLocaleDateString('es-PE') : 'Sin acceso'}
                  </p>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-c)] p-4">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            Anterior
          </Button>
          <span className="text-sm text-[var(--muted)]">
            Página {page} de {totalPages}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  )
}
