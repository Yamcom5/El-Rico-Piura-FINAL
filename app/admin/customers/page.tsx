import { createClient } from '@/lib/supabase/server'
import { getAdminCustomers } from '@/lib/v2/admin'
import { CustomersTable } from '@/components/v2/admin/customers-table'

export default async function V2AdminCustomersPage() {
  const supabase = await createClient()
  const customers = await getAdminCustomers(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Operación</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Clientes</h1>
      </div>
      <CustomersTable customers={customers} />
    </div>
  )
}
