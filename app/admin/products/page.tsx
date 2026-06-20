import { createClient } from '@/lib/supabase/server'
import { getAdminProductsData } from '@/lib/v2/admin'
import { ProductsManager } from '@/components/v2/admin/products-manager'

export default async function V2AdminProductsPage() {
  const supabase = await createClient()
  const [data, extrasResult, productExtrasResult] = await Promise.all([
    getAdminProductsData(supabase),
    supabase.from('extras').select('id, name, price').eq('is_active', true).order('order_index'),
    supabase.from('product_extras').select('product_id, extra_id, max_quantity'),
  ])

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Catálogo</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Productos</h1>
      </div>
      <ProductsManager
        initialProducts={data.products}
        initialCategories={data.categories}
        initialExtras={extrasResult.data || []}
        initialProductExtras={productExtrasResult.data || []}
      />
    </div>
  )
}
