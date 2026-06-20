'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { Anchor, Citrus, Fish, ShoppingCart, Sparkles, Store, Waves } from 'lucide-react'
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
    <main className="min-h-screen bg-[linear-gradient(180deg,#eef9f6_0%,#fffaf0_28%,#fff6e8_100%)] pb-28">
      <section className="border-b border-[#b7ddd7]/55 bg-[#092f2d] text-white">
        <div className="page-shell py-6 sm:py-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-black uppercase tracking-[0.22em] text-[#7fd7cc]">
                <Waves className="h-4 w-4" />
                Carta marina
              </p>
              <h1 className="mt-4 max-w-3xl text-4xl font-black uppercase leading-none sm:text-5xl lg:text-6xl">
                Frescura costera lista para pedir.
              </h1>
              <p className="mt-4 max-w-2xl text-sm font-semibold leading-6 text-[#c7e6e2] sm:text-base">
                Navega por categorias reales, elige tu plato, suma extras y envia tu pedido al carrito con precios claros.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/[0.08] p-2 text-center">
              <MenuMetric label="Categoria" value={categoryProducts.length} />
              <MenuMetric label="Promos" value={discountCount} />
              <MenuMetric label="Extras" value={extrasCount} />
            </div>
          </div>
        </div>
      </section>

      <section className="sticky top-[4.5rem] z-30 border-b border-[#b7ddd7]/55 bg-[#fffdf8]/95 shadow-sm shadow-[#0f6f68]/10 backdrop-blur-xl">
        <div className="page-shell">
          <div className="category-rail flex gap-3 overflow-x-auto py-3 sm:gap-4 sm:py-4">
            {loading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-24 min-w-[132px] rounded-[1.4rem]" />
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
                      className={`group grid min-w-[132px] grid-rows-[58px_auto_auto] rounded-[1.4rem] border p-2 text-left transition duration-300 sm:min-w-[158px] sm:grid-rows-[68px_auto_auto] ${
                        active
                          ? 'border-[#0f6f68] bg-[#0f6f68] text-white shadow-lg shadow-[#0f6f68]/20'
                          : 'border-[#d8efe9] bg-white hover:-translate-y-0.5 hover:border-[#75cfc4] hover:shadow-lg hover:shadow-[#0f6f68]/10'
                      }`}
                    >
                      <div
                        className={`flex h-14 w-full items-center justify-center overflow-hidden rounded-[1rem] border transition sm:h-16 ${
                          active ? 'border-white/25 bg-white/[0.12]' : 'border-transparent bg-[#eef9f6]'
                        }`}
                      >
                        {preview ? (
                          <img src={preview} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Store className={`h-7 w-7 ${active ? 'text-white' : 'text-[#0f6f68]'}`} />
                        )}
                      </div>
                      <p className={`mt-2 line-clamp-1 text-sm font-black ${active ? 'text-white' : 'text-foreground'}`}>
                        {category.name}
                      </p>
                      <p className={`text-xs font-bold ${active ? 'text-white/78' : 'text-muted-foreground'}`}>
                        {count} opciones
                      </p>
                    </button>
                  )
                })}
          </div>
        </div>
      </section>

      <section className="page-shell py-5 sm:py-8">
        {error && (
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="mb-6 overflow-hidden rounded-[2rem] border border-[#b7ddd7] bg-white shadow-xl shadow-[#0f6f68]/10">
          <div className="grid min-h-[300px] lg:grid-cols-[minmax(300px,38%)_1fr]">
            <div className="relative min-h-[240px] overflow-hidden bg-[#092f2d] lg:min-h-[300px]">
              {selectedPreview ? (
                <img src={selectedPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_40%_25%,rgba(127,215,204,0.35),transparent_16rem),linear-gradient(135deg,#0b3e3b,#092f2d)]">
                  <Fish className="h-16 w-16 text-white/65" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#061c1b]/82 via-[#061c1b]/14 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/[0.18] bg-white/[0.92] p-4 text-foreground shadow-xl backdrop-blur">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#0f6f68]">Ahora viendo</p>
                <p className="line-clamp-1 text-lg font-black">{selectedCategoryData?.name || 'Productos'}</p>
              </div>
            </div>

            <div className="grid p-5 sm:p-7 lg:p-8">
              <div className="flex h-full flex-col justify-between gap-8">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#b7ddd7] bg-[#eef9f6] px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-[#0f6f68]">
                    <Citrus className="h-4 w-4" />
                    Limon, mar y sabor piurano
                  </div>
                  <h2 className="max-w-3xl text-4xl font-black uppercase leading-[0.98] text-foreground sm:text-5xl lg:text-6xl">
                    {selectedCategoryData?.name || 'Productos'}
                  </h2>
                  <p className="max-w-2xl text-sm font-semibold leading-6 text-muted-foreground sm:text-base">
                    Platos frescos para escoger sin vueltas: imagen protagonista, precio claro y personalizacion antes del carrito.
                  </p>
                </div>

                <div className="category-rail flex gap-3 overflow-x-auto pb-1">
                  <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
                    Todos
                  </FilterButton>
                  <FilterButton active={filter === 'discounts'} onClick={() => setFilter('discounts')}>
                    Promos
                  </FilterButton>
                  <FilterButton active={filter === 'extras'} onClick={() => setFilter('extras')}>
                    Con extras
                  </FilterButton>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.2em] text-primary">Carta disponible</p>
            <h3 className="text-3xl font-black text-foreground">{filteredProducts.length} platos para pedir</h3>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#b7ddd7] bg-white px-4 py-2 text-sm font-black text-[#0f6f68]">
            <Anchor className="h-4 w-4" />
            Frescura costera
          </span>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-[440px] rounded-[1.75rem]" />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <MenuProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-[#b7ddd7] bg-white p-12 text-center shadow-sm">
            <p className="text-lg font-black text-foreground">No encontramos productos para esta seleccion.</p>
            <p className="mt-2 font-semibold text-muted-foreground">Prueba otra categoria o limpia los filtros.</p>
          </div>
        )}
      </section>

      {cartCount > 0 && (
        <Link href="/cart" className="menu-mobile-cart bg-[#0f6f68]">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Tu pedido marino</p>
              <p className="truncate font-black">{cartCount} productos en carrito</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-3 py-2 font-black text-[#0f6f68]">
              S/ {total.toFixed(2)}
              <ShoppingCart className="h-5 w-5" />
            </span>
          </div>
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
      className={`shrink-0 rounded-2xl border px-5 py-3 text-sm font-black uppercase transition ${
        active
          ? 'border-[#0f6f68] bg-[#0f6f68] text-white shadow-lg shadow-[#0f6f68]/20'
          : 'border-[#b7ddd7] bg-white text-[#315f58] hover:border-[#75cfc4] hover:text-[#0f6f68]'
      }`}
    >
      {children}
    </button>
  )
}

function MenuMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white/10 p-3">
      <p className="text-2xl font-black leading-none text-white">{value}</p>
      <p className="mt-1 text-[10px] font-black uppercase tracking-[0.12em] text-[#a9d7d2]">{label}</p>
    </div>
  )
}
