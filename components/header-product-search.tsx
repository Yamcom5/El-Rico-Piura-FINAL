'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X, Plus, Check } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProductCustomizerDialog } from '@/components/shop/product-customizer-dialog'
import { useCart } from '@/lib/cart-context'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import { getShopCatalog, type ProductExtraOption, type ShopProduct } from '@/lib/products'
import { createClient } from '@/lib/supabase/client'

export function HeaderProductSearch() {
  const { addItem } = useCart()
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null)
  const [selectedFlavor, setSelectedFlavor] = useState(PRODUCT_FLAVORS[0])
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({})
  const [addedProductId, setAddedProductId] = useState<string | null>(null)

  useEffect(() => {
    setOpen(false)
    setQuery('')
  }, [pathname])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open || loaded || loading) return

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const supabase = createClient()
        const catalog = await getShopCatalog(supabase)
        setProducts(catalog.products)
        setLoaded(true)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el catalogo')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [loaded, loading, open])

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  const normalizedQuery = query.trim().toLowerCase()
  const results = normalizedQuery
    ? products
        .filter((product) => {
          const haystack = `${product.name} ${product.description || ''}`.toLowerCase()
          return haystack.includes(normalizedQuery)
        })
        .slice(0, 6)
    : products.slice(0, 6)

  const extras = selectedProduct?.extras || []
  const selectedExtraItems = useMemo(
    () =>
      extras
        .map((extra) => ({ ...extra, quantity: selectedExtras[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [extras, selectedExtras],
  )
  const extrasTotal = selectedExtraItems.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const total = (selectedProduct?.price || 0) + extrasTotal
  const discount = Math.max(0, Math.round(selectedProduct?.discount_percent || 0))

  const updateExtra = (extra: ProductExtraOption, nextQuantity: number) => {
    const quantity = Math.max(0, Math.min(extra.max_quantity, nextQuantity))
    setSelectedExtras((current) => {
      const next = { ...current }
      if (quantity === 0) delete next[extra.id]
      else next[extra.id] = quantity
      return next
    })
  }

  const openProduct = (product: ShopProduct) => {
    setSelectedProduct(product)
    setSelectedFlavor(PRODUCT_FLAVORS[0])
    setSelectedExtras({})
  }

  const handleAddToCart = () => {
    if (!selectedProduct) return

    const extrasLabel = selectedExtraItems
      .map((extra) => `${extra.name}${extra.quantity > 1 ? ` x${extra.quantity}` : ''}`)
      .join(', ')
    const optionsLabel = [`Sabor: ${selectedFlavor}`, extrasLabel ? `Extras: ${extrasLabel}` : '']
      .filter(Boolean)
      .join(' | ')

    addItem({
      productId: selectedProduct.id,
      cartKey: `${selectedProduct.id}:${selectedFlavor}:${selectedExtraItems
        .map((extra) => `${extra.id}x${extra.quantity}`)
        .sort()
        .join(',')}`,
      productName: selectedProduct.name,
      price: total,
      quantity: 1,
      image_url: selectedProduct.image_url || '',
      optionsLabel,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
    })

    setAddedProductId(selectedProduct.id)
    setSelectedProduct(null)
    setOpen(false)
    setQuery('')
    window.setTimeout(() => setAddedProductId(null), 1800)
  }

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? 'Cerrar busqueda de productos' : 'Buscar productos'}
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
      </Button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,430px)] overflow-hidden rounded-2xl border bg-white shadow-2xl shadow-black/15">
          <div className="border-b bg-[#fff8ed] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar plato, combo, bebida..."
                className="h-11 rounded-xl bg-white pl-9 font-semibold"
                aria-label="Buscar productos"
              />
            </div>
          </div>

          <div className="max-h-[430px] overflow-y-auto p-2">
            {loading && (
              <p className="px-3 py-6 text-center text-sm font-semibold text-muted-foreground">
                Cargando productos...
              </p>
            )}
            {error && !loading && (
              <p className="px-3 py-6 text-center text-sm font-semibold text-red-600">{error}</p>
            )}
            {!loading && !error && results.length === 0 && (
              <p className="px-3 py-6 text-center text-sm font-semibold text-muted-foreground">
                No encontramos productos.
              </p>
            )}
            {!loading &&
              !error &&
              results.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => openProduct(product)}
                  className="grid w-full grid-cols-[64px_1fr_auto] items-center gap-3 rounded-xl p-2 text-left transition hover:bg-[#fff4e4]"
                >
                  <div className="h-16 w-16 overflow-hidden rounded-xl bg-muted">
                    {product.image_url ? (
                      <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-black text-foreground">{product.name}</p>
                    {product.description && (
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{product.description}</p>
                    )}
                    <div className="mt-1 flex items-center gap-2">
                      <span className="font-black text-primary">S/ {product.price.toFixed(2)}</span>
                      {product.original_price && (
                        <span className="text-xs font-semibold text-muted-foreground line-through">
                          S/ {product.original_price.toFixed(2)}
                        </span>
                      )}
                      {product.discount_percent ? (
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-black text-secondary-foreground">
                          -{Math.round(product.discount_percent)}%
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-[#1f5f35]">
                    {addedProductId === product.id ? <Check className="h-5 w-5" /> : <Plus className="h-6 w-6" />}
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}

      {selectedProduct && (
        <ProductCustomizerDialog
          open={Boolean(selectedProduct)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setSelectedProduct(null)
          }}
          name={selectedProduct.name}
          price={selectedProduct.price}
          discount={discount}
          imageUrl={selectedProduct.image_url || undefined}
          extras={extras}
          selectedFlavor={selectedFlavor}
          selectedExtras={selectedExtras}
          selectedExtraItems={selectedExtraItems}
          extrasTotal={extrasTotal}
          total={total}
          onFlavorChange={setSelectedFlavor}
          onExtraChange={updateExtra}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  )
}
