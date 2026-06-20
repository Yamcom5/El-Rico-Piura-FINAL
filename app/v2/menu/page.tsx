import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/v2/catalog'
import { MenuBrowser } from '@/components/v2/menu-browser'
import { SectionHeading } from '@/components/v2/section-heading'

export default async function V2MenuPage() {
  const supabase = await createClient()
  const { categories, products } = await getCatalog(supabase)

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <SectionHeading eyebrow="Carta" title="Nuestro menú" align="left" className="mb-8" />
      <MenuBrowser categories={categories} products={products} />
    </main>
  )
}
