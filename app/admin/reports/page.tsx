import { createClient } from '@/lib/supabase/server'
import { getAdminReportData } from '@/lib/v2/admin'
import { ReportsView } from '@/components/v2/admin/reports-view'

export default async function V2AdminReportsPage() {
  const supabase = await createClient()
  const data = await getAdminReportData(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Análisis</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Reportes</h1>
      </div>
      <ReportsView orders={data.orders} extras={data.extras} totalCustomers={data.totalCustomers} />
    </div>
  )
}
