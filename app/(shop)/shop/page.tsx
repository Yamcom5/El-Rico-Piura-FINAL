'use client'

import { useEffect, useState } from 'react'
import { Flame, MapPin, Search } from 'lucide-react'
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
  const categoryProducts = selectedCategory
    ? products.filter((product) => product.category_id === selectedCategory)
    : products
  const filteredProducts = normalizedSearch
    ? categoryProducts.filter((product) => {
        const haystack = `${product.name} ${product.description ?? ''}`.toLowerCase()
        return haystack.includes(normalizedSearch)
      })
    : categoryProducts

  return (
    <div className="page-shell py-10">
      <div className="warm-band mb-10 overflow-hidden rounded-2xl border p-6 text-white shadow-xl shadow-primary/15 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-cyan-100">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
              <Flame className="h-4 w-4" />
              Favoritos calientes
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 backdrop-blur">
              <MapPin className="h-4 w-4" />
              Delivery en Piura
            </span>
          </div>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">
            Elige tu plato y personalízalo al momento
          </h1>
          <p className="max-w-2xl text-base leading-7 text-white/85 sm:text-lg">
            Sabores peruanos, porciones generosas y una experiencia clara desde el menú hasta el carrito.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            <strong>Error:</strong> {error}
          </p>
          <p className="mt-2 text-xs text-red-600">
            Asegúrate de que Supabase esté correctamente configurado en la integración.
          </p>
        </div>
      )}

      {loading && !error && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-48 rounded-xl" />
          ))}
        </div>
      )}

      {categories.length > 0 && !error && !loading && (
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
          <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_320px] lg:items-center">
            <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-xl border bg-card/80 p-1.5 shadow-sm">
              {categories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className="rounded-lg px-4 py-2 font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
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
                placeholder="Buscar plato"
                className="h-11 rounded-xl pl-9"
                aria-label="Buscar productos"
              />
            </div>
          </div>

          {categories.map((category) => (
            <TabsContent key={category.id} value={category.id} className="mt-8">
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
                        ? 'No encontramos productos con esa búsqueda'
                        : 'No hay productos disponibles en esta categoría'}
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
          <p className="text-lg text-muted-foreground">No hay categorías disponibles</p>
        </div>
      )}
    </div>
  )
}
