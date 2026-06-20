import { createClient } from '@/lib/supabase/server'
import { getAdminDiscountsData } from '@/lib/v2/admin'
import { DiscountsManager } from '@/components/v2/admin/discounts-manager'

export default async function V2AdminDiscountsPage() {
  const supabase = await createClient()
  const data = await getAdminDiscountsData(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Catálogo</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Descuentos</h1>
      </div>
      <DiscountsManager initialDiscounts={data.discounts} initialCategories={data.categories} initialProducts={data.products} />
    </div>
  )
}
