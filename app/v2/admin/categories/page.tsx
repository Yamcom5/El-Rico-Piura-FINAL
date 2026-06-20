import { createClient } from '@/lib/supabase/server'
import { getAdminCategories } from '@/lib/v2/admin'
import { CategoriesManager } from '@/components/v2/admin/categories-manager'

export default async function V2AdminCategoriesPage() {
  const supabase = await createClient()
  const categories = await getAdminCategories(supabase)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Catálogo</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Categorías</h1>
      </div>
      <CategoriesManager initial={categories} />
    </div>
  )
}
