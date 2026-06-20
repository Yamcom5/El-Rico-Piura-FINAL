import { createClient } from '@/lib/supabase/server'
import { getAdminOrders } from '@/lib/v2/admin'
import { AdminOrdersTable } from '@/components/v2/admin/orders-table'

export default async function V2AdminOrdersPage() {
  const supabase = await createClient()
  const orders = await getAdminOrders(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Operación</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Órdenes</h1>
      </div>
      <AdminOrdersTable orders={orders} />
    </div>
  )
}
