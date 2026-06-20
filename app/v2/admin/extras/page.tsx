import { createClient } from '@/lib/supabase/server'
import { getAdminExtrasData } from '@/lib/v2/admin'
import { ExtrasManager } from '@/components/v2/admin/extras-manager'

export default async function V2AdminExtrasPage() {
  const supabase = await createClient()
  const data = await getAdminExtrasData(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Catálogo</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Extras</h1>
      </div>
      <ExtrasManager
        initialExtras={data.extras}
        initialCategories={data.categories}
        initialProducts={data.products}
        initialCategoryLinks={data.categoryLinks}
        initialProductLinks={data.productLinks}
      />
    </div>
  )
}
