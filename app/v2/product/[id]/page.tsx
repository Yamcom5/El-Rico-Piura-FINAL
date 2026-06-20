import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProductDetail } from '@/lib/v2/catalog'
import { ProductDetailView } from '@/components/v2/product-detail-view'

export default async function V2ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const product = await getProductDetail(supabase, id)

  if (!product || !product.is_available) {
    notFound()
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <ProductDetailView product={product} />
    </main>
  )
}
