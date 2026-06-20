'use client'

import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { Anchor, Citrus, Fish, MapPin, Search, ShoppingCart, Sparkles, Tag, Timer, Utensils } from 'lucide-react'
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
    <div className="bg-[linear-gradient(180deg,#eef9f6_0%,#fffaf0_34%,#fff6e8_100%)]">
      <div className="page-shell py-8 sm:py-10">
        <div className="mb-6 overflow-hidden rounded-[2rem] border border-[#b7ddd7] bg-[#092f2d] text-white shadow-xl shadow-[#0f6f68]/20">
          <div className="grid gap-0 lg:grid-cols-[1fr_360px]">
            <div className="p-5 sm:p-8">
              <div className="flex flex-wrap gap-3 text-sm font-black text-[#d5f1ed]">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                  <Fish className="h-4 w-4 text-[#7fd7cc]" />
                  Cevicheria fresca
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                  <MapPin className="h-4 w-4 text-[#ffe35c]" />
                  Delivery en Piura
                </span>
              </div>
              <h1 className="mt-5 max-w-3xl text-4xl font-black uppercase leading-none text-white sm:text-5xl">
                Catalogo costero para pedir sin vueltas.
              </h1>
              <p className="mt-4 max-w-2xl text-base font-semibold leading-7 text-[#c7e6e2] sm:text-lg">
                Busca tu ceviche, chicharron o bebida fria, personaliza extras y confirma cada plato con precios claros.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-white/10 bg-white/[0.08] p-4 text-center lg:border-l lg:border-t-0">
              <HeroMetric icon={Timer} label="Rapido" value="2 min" />
              <HeroMetric icon={Citrus} label="Fresco" value="limon y mar" />
              <HeroMetric icon={ShoppingCart} label="Pedido" value="simple" />
            </div>
          </div>
        </div>

        {categories.length > 0 && !error && !loading && (
          <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button type="button" onClick={() => setSelectedCategory(categories[0].id)} className="rounded-[1.5rem] border border-[#b7ddd7] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#75cfc4] hover:shadow-lg hover:shadow-[#0f6f68]/10">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eef9f6] text-[#0f6f68]">
                <Tag className="h-5 w-5" />
              </span>
              <p className="text-sm font-black text-foreground">Promos y favoritos</p>
              <p className="mt-1 text-xs font-semibold leading-5 text-muted-foreground">Ofertas, descuentos y platos destacados.</p>
            </button>
            {categories.slice(0, 3).map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className="rounded-[1.5rem] border border-[#b7ddd7] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#75cfc4] hover:shadow-lg hover:shadow-[#0f6f68]/10"
              >
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eef9f6] text-[#0f6f68]">
                  <Utensils className="h-5 w-5" />
                </span>
                <p className="text-sm font-black text-foreground">{category.name}</p>
                <p className="mt-1 text-xs font-semibold leading-5 text-muted-foreground">
                  {products.filter((product) => product.category_id === category.id).length} opciones para pedir.
                </p>
              </button>
            ))}
          </section>
        )}

        {error && (
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-700">
              <strong>Error:</strong> {error}
            </p>
            <p className="mt-2 text-xs font-semibold text-red-600">
              Asegurate de que Supabase este correctamente configurado en la integracion.
            </p>
          </div>
        )}

        {loading && !error && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-64 rounded-[1.5rem]" />
            ))}
          </div>
        )}

        {featuredProducts.length > 0 && !error && !loading && (
          <section className="mb-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Promociones</p>
                <h2 className="text-2xl font-black text-foreground">Destacados frescos para pedir ahora</h2>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#b7ddd7] bg-white px-4 py-2 text-sm font-black text-[#0f6f68]">
                <Anchor className="h-4 w-4" />
                Ahorra en tus favoritos
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {featuredProducts.map((product) => (
                <div
                  key={product.id}
                  className="group overflow-hidden rounded-[1.75rem] border border-[#b7ddd7] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#0f6f68]/20"
                >
                  <div className="grid min-h-[280px] sm:grid-cols-[44%_1fr]">
                    <div className="relative min-h-52 overflow-hidden bg-[#092f2d] sm:min-h-full">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="h-full w-full bg-[radial-gradient(circle_at_35%_20%,rgba(127,215,204,0.35),transparent_16rem),linear-gradient(135deg,#0b3e3b,#092f2d)]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#061c1b]/65 to-transparent" />
                      {product.discount_percent ? (
                        <span className="absolute left-4 top-4 rounded-full bg-secondary px-3 py-1 text-sm font-black text-secondary-foreground shadow">
                          -{Math.round(product.discount_percent)}%
                        </span>
                      ) : null}
                    </div>

                    <div className="flex min-w-0 flex-col justify-between p-5 sm:p-6">
                      <div>
                        <p className="inline-flex rounded-full bg-[#eef9f6] px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-[#0f6f68]">
                          Promo marina
                        </p>
                        <h3 className="mt-3 line-clamp-2 text-3xl font-black leading-tight text-foreground">
                          {product.name}
                        </h3>
                        {product.description ? (
                          <p className="mt-3 line-clamp-2 text-sm font-semibold leading-6 text-muted-foreground">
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
                              <span className="text-sm font-bold text-muted-foreground line-through">
                                S/ {product.original_price.toFixed(2)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(product.category_id)}
                          className="rounded-2xl bg-[#0f6f68] px-5 py-3 text-sm font-black text-white shadow-lg shadow-[#0f6f68]/20 transition hover:bg-[#0b5f59]"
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
            <div className="sticky top-[4.5rem] z-30 -mx-4 mb-6 border-y border-[#b7ddd7]/55 bg-[#fffdf8]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
                <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-[#b7ddd7] bg-white p-1.5 shadow-sm">
                  {categories.map((category) => (
                    <TabsTrigger
                      key={category.id}
                      value={category.id}
                      className="rounded-xl px-4 py-2.5 font-black text-[#315f58] data-[state=active]:bg-[#0f6f68] data-[state=active]:text-white"
                    >
                      {category.name}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Buscar ceviche, combo, bebida..."
                    className="h-12 rounded-2xl border-[#b7ddd7] bg-white pl-11 font-semibold shadow-sm"
                    aria-label="Buscar productos"
                  />
                </div>
              </div>
            </div>

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-primary">Ahora viendo</p>
                <h2 className="text-3xl font-black text-foreground">{selectedCategoryName}</h2>
              </div>
              <p className="rounded-full border border-[#b7ddd7] bg-white px-4 py-2 text-sm font-black text-[#0f6f68]">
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
                    <div className="col-span-full rounded-[1.75rem] border border-[#b7ddd7] bg-white py-12 text-center">
                      <p className="font-semibold text-muted-foreground">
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
          <div className="rounded-[1.75rem] border border-[#b7ddd7] bg-white py-12 text-center">
            <p className="text-lg font-semibold text-muted-foreground">No hay categorias disponibles</p>
          </div>
        )}
      </div>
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
    <div className="rounded-xl bg-white/10 p-3">
      <Icon className="mx-auto h-5 w-5 text-[#ffe35c]" />
      <p className="mt-2 text-xs font-semibold text-[#c7e6e2]">{label}</p>
      <p className="text-sm font-black text-white">{value}</p>
    </div>
  )
}
