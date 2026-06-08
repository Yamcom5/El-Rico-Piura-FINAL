'use client'

import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { Flame, MapPin, Search, ShoppingCart, Sparkles, Tag, Timer, Utensils } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getShopCatalog, type ShopCategory, type ShopProduct } from '@/lib/products'
import { createClient } from '@/lib/supabase/client'

export default function ShopPage() {
  const [categories, setCategories] = useState<ShopCategory[]>([])
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient()
        const catalog = await getShopCatalog(supabase)

        setCategories(catalog.categories)
        setProducts(catalog.products)

        if (catalog.categories.length > 0) {
          setSelectedCategory(catalog.categories[0].id)
        }
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Error al cargar productos'
        console.error('Error loading products:', errorMessage)
        setError(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const selectedCategoryName = categories.find((category) => category.id === selectedCategory)?.name || 'Menu'
  const categoryProducts = selectedCategory
    ? products.filter((product) => product.category_id === selectedCategory)
    : products
  const filteredProducts = normalizedSearch
    ? categoryProducts.filter((product) => {
        const haystack = `${product.name} ${product.description ?? ''}`.toLowerCase()
        return haystack.includes(normalizedSearch)
      })
    : categoryProducts
  const featuredProducts = useMemo(
    () => products.filter((product) => product.discount_percent || product.original_price).slice(0, 2),
    [products],
  )

  return (
    <div className="page-shell py-8 sm:py-10">
      <div className="promo-surface mb-6 overflow-hidden rounded-2xl border border-red-900/10 p-5 text-white shadow-xl shadow-primary/20 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap gap-3 text-sm font-black text-yellow-100">
              <span className="inline-flex items-center gap-2 rounded-full bg-black/18 px-3 py-1 backdrop-blur">
                <Flame className="h-4 w-4" />
                Platos al momento
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-black/18 px-3 py-1 backdrop-blur">
                <MapPin className="h-4 w-4" />
                Delivery en Piura
              </span>
            </div>
            <h1 className="max-w-3xl text-4xl font-black leading-tight text-white drop-shadow-sm sm:text-5xl">
              Elige, personaliza y manda tu pedido al carrito.
            </h1>
            <p className="max-w-2xl text-base font-medium leading-7 text-white/92 sm:text-lg">
              Menu visual, precios claros y extras disponibles antes de confirmar cada plato.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-black/18 p-2 text-center backdrop-blur">
            <HeroMetric icon={Timer} label="Rapido" value="2 min" />
            <HeroMetric icon={Sparkles} label="Extras" value="a tu gusto" />
            <HeroMetric icon={ShoppingCart} label="Carrito" value="simple" />
          </div>
        </div>
      </div>

      {categories.length > 0 && !error && !loading && (
        <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button type="button" onClick={() => setSelectedCategory(categories[0].id)} className="category-pill">
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
              <Tag className="h-4 w-4" />
            </span>
            <p className="text-sm font-black text-foreground">Promos y favoritos</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Ofertas, descuentos y platos destacados.</p>
          </button>
          {categories.slice(0, 3).map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              className="category-pill"
            >
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                <Utensils className="h-4 w-4" />
              </span>
              <p className="text-sm font-black text-foreground">{category.name}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {products.filter((product) => product.category_id === category.id).length} opciones para pedir.
              </p>
            </button>
          ))}
        </section>
      )}

      {error && (
        <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            <strong>Error:</strong> {error}
          </p>
          <p className="mt-2 text-xs text-red-600">
            Asegurate de que Supabase este correctamente configurado en la integracion.
          </p>
        </div>
      )}

      {loading && !error && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-64 rounded-xl" />
          ))}
        </div>
      )}

      {featuredProducts.length > 0 && !error && !loading && (
        <section className="mb-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Promociones</p>
              <h2 className="text-2xl font-black text-foreground">Destacados para pedir ahora</h2>
            </div>
            <span className="rounded-full border bg-card px-4 py-2 text-sm font-bold text-muted-foreground">
              Ahorra en tus favoritos
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
          {featuredProducts.map((product) => (
            <div
              key={product.id}
              className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/10"
            >
              <div className="grid min-h-[260px] sm:grid-cols-[42%_1fr]">
                <div className="relative min-h-48 overflow-hidden bg-zinc-950 sm:min-h-full">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-zinc-900 to-zinc-800" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                  {product.discount_percent ? (
                    <span className="absolute left-4 top-4 rounded-full bg-secondary px-3 py-1 text-sm font-black text-secondary-foreground shadow">
                      -{Math.round(product.discount_percent)}%
                    </span>
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <p className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-primary">
                      Promo destacada
                    </p>
                    <h3 className="mt-3 line-clamp-2 text-3xl font-black leading-tight text-foreground">
                      {product.name}
                    </h3>
                    {product.description ? (
                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
                        {product.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Desde</p>
                      <div className="mt-1 flex flex-wrap items-baseline gap-2">
                        <span className="text-3xl font-black leading-none text-primary">S/ {product.price.toFixed(2)}</span>
                        {product.original_price ? (
                          <span className="text-sm text-muted-foreground line-through">
                            S/ {product.original_price.toFixed(2)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(product.category_id)}
                      className="rounded-xl bg-primary px-5 py-3 text-sm font-black text-white shadow-lg shadow-primary/20 transition hover:bg-primary/90"
                    >
                      Ver categoria
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          </div>
        </section>
      )}

      {categories.length > 0 && !error && !loading && (
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
          <div className="sticky top-16 z-30 -mx-4 mb-6 border-y bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center">
              <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border bg-card p-1.5 shadow-sm">
                {categories.map((category) => (
                  <TabsTrigger
                    key={category.id}
                    value={category.id}
                    className="rounded-lg px-4 py-2.5 font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    {category.name}
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar ceviche, combo, bebida..."
                  className="h-12 rounded-xl border-primary/20 bg-card pl-10 font-medium shadow-sm"
                  aria-label="Buscar productos"
                />
              </div>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Ahora viendo</p>
              <h2 className="text-3xl font-black text-foreground">{selectedCategoryName}</h2>
            </div>
            <p className="rounded-full border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground">
              {filteredProducts.length} platos disponibles
            </p>
          </div>

          {categories.map((category) => (
            <TabsContent key={category.id} value={category.id} className="mt-0">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      id={product.id}
                      name={product.name}
                      description={product.description || undefined}
                      price={product.price}
                      original_price={product.original_price || undefined}
                      discount_percent={product.discount_percent || undefined}
                      image_url={product.image_url || undefined}
                      extras={product.extras || []}
                    />
                  ))
                ) : (
                  <div className="soft-panel col-span-full py-12 text-center">
                    <p className="text-muted-foreground">
                      {normalizedSearch
                        ? 'No encontramos productos con esa busqueda'
                        : 'No hay productos disponibles en esta categoria'}
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {categories.length === 0 && !loading && (
        <div className="soft-panel py-12 text-center">
          <p className="text-lg text-muted-foreground">No hay categorias disponibles</p>
        </div>
      )}
    </div>
  )
}

function HeroMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg bg-white/12 p-3">
      <Icon className="mx-auto h-5 w-5 text-yellow-200" />
      <p className="mt-2 text-xs font-semibold text-white/75">{label}</p>
      <p className="text-sm font-black text-white">{value}</p>
    </div>
  )
}
