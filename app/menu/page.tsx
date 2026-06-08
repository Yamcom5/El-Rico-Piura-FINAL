'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { ShoppingCart, Store, Tag } from 'lucide-react'
import { MenuProductCard } from '@/components/menu/menu-product-card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/lib/cart-context'
import { getShopCatalog, type ShopCategory, type ShopProduct } from '@/lib/products'
import { createClient } from '@/lib/supabase/client'

type MenuFilter = 'all' | 'discounts' | 'extras'

export default function MenuPage() {
  const { total, items } = useCart()
  const [categories, setCategories] = useState<ShopCategory[]>([])
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [filter, setFilter] = useState<MenuFilter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadCatalog() {
      try {
        const supabase = createClient()
        const catalog = await getShopCatalog(supabase)
        setCategories(catalog.categories)
        setProducts(catalog.products)
        setSelectedCategory(catalog.categories[0]?.id || '')
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el menu')
      } finally {
        setLoading(false)
      }
    }

    loadCatalog()
  }, [])

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const selectedCategoryData = categories.find((category) => category.id === selectedCategory)
  const categoryProducts = selectedCategory
    ? products.filter((product) => product.category_id === selectedCategory)
    : products

  const filteredProducts = categoryProducts.filter((product) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'discounts' && Boolean(product.discount_percent && product.discount_percent > 0)) ||
      (filter === 'extras' && Boolean(product.extras?.length))

    return matchesFilter
  })

  const categoryPreview = (categoryId: string) =>
    products.find((product) => product.category_id === categoryId && product.image_url)?.image_url || ''
  const selectedPreview = selectedCategory ? categoryPreview(selectedCategory) : ''
  const discountCount = categoryProducts.filter((product) => product.discount_percent && product.discount_percent > 0).length
  const extrasCount = categoryProducts.filter((product) => product.extras?.length).length

  return (
    <main className="min-h-screen bg-[#fff8ed] pb-24">
      <section className="border-b bg-white">
        <div className="page-shell">
          <div className="flex gap-8 overflow-x-auto py-5">
            {loading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-24 min-w-28 rounded-xl" />
                ))
              : categories.map((category) => {
                  const active = category.id === selectedCategory
                  const preview = categoryPreview(category.id)
                  const count = products.filter((product) => product.category_id === category.id).length

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(category.id)
                        setFilter('all')
                      }}
                      className="group min-w-28 text-center"
                    >
                      <div
                        className={`mx-auto flex h-16 w-24 items-center justify-center overflow-hidden rounded-xl border bg-[#f7ead8] transition ${
                          active
                            ? 'border-primary shadow-lg shadow-primary/15'
                            : 'border-transparent group-hover:border-primary/30'
                        }`}
                      >
                        {preview ? (
                          <img src={preview} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Store className="h-8 w-8 text-primary" />
                        )}
                      </div>
                      <p className={`mt-2 line-clamp-1 text-sm font-black ${active ? 'text-primary' : 'text-foreground'}`}>
                        {category.name}
                      </p>
                      <p className="text-xs font-semibold text-muted-foreground">{count} opciones</p>
                      <span
                        className={`mx-auto mt-2 block h-1 w-12 rounded-full transition ${
                          active ? 'bg-primary' : 'bg-transparent group-hover:bg-primary/30'
                        }`}
                      />
                    </button>
                  )
                })}
          </div>
        </div>
      </section>

      <section className="page-shell py-8">
        {error && (
          <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-7 overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="grid lg:h-[220px] lg:grid-cols-[220px_1fr]">
          <div className="relative hidden h-[220px] overflow-hidden bg-[#123d25] lg:block">
            {selectedPreview ? (
              <img src={selectedPreview} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Tag className="h-16 w-16 text-white/35" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </div>
          <div className="grid min-h-[220px] gap-5 p-5 lg:h-[220px] lg:items-center lg:p-6">
            <div className="grid h-full grid-rows-[auto_1fr_auto]">
              <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Menu</p>
              <div className="mt-2">
                <h1 className="max-w-3xl text-4xl font-black uppercase leading-[1.04] text-foreground sm:text-5xl">
                  {selectedCategoryData?.name || 'Productos'}
                </h1>
              </div>
              <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold text-muted-foreground">
                <span>{categoryProducts.length} productos</span>
                <span>{discountCount} con descuento</span>
                <span>{extrasCount} con extras</span>
              </div>
            </div>
          </div>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-3">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
            Todos
          </FilterButton>
          <FilterButton active={filter === 'discounts'} onClick={() => setFilter('discounts')}>
            Con descuento
          </FilterButton>
          <FilterButton active={filter === 'extras'} onClick={() => setFilter('extras')}>
            Con extras
          </FilterButton>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-[430px] rounded-xl" />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <MenuProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border bg-white p-12 text-center">
            <p className="text-lg font-black text-foreground">No encontramos productos para esta seleccion.</p>
            <p className="mt-2 text-muted-foreground">Prueba otra categoria o limpia los filtros.</p>
          </div>
        )}
      </section>

      {cartCount > 0 && (
        <Link
          href="/cart"
          className="fixed bottom-5 left-4 right-4 z-40 flex items-center justify-between rounded-2xl bg-[#1f6b36] px-5 py-4 text-white shadow-2xl shadow-black/20 md:left-auto md:w-96"
        >
          <span className="font-black">{cartCount} productos en carrito</span>
          <span className="inline-flex items-center gap-2 font-black">
            S/ {total.toFixed(2)}
            <ShoppingCart className="h-5 w-5" />
          </span>
        </Link>
      )}
    </main>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-5 py-3 text-sm font-black uppercase transition ${
        active
          ? 'border-[#1f6b36] bg-[#1f6b36] text-white shadow-lg shadow-[#1f6b36]/20'
          : 'border-foreground/20 bg-white text-foreground hover:border-[#1f6b36] hover:text-[#1f6b36]'
      }`}
    >
      {children}
    </button>
  )
}
