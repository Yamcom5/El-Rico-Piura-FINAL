'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ClientAlert, ClientEmptyState, ClientPageLoader } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCart } from '@/lib/cart-context'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import { getProductDetail, type ProductDetail } from '@/lib/products'
import { createClient } from '@/lib/supabase/client'
import { Check, ChevronLeft, Minus, Plus, ShoppingCart } from 'lucide-react'

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  const { addItem } = useCart()
  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedFlavor, setSelectedFlavor] = useState(PRODUCT_FLAVORS[0])
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({})
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    async function loadProduct() {
      setError('')

      try {
        const supabase = createClient()
        setProduct(await getProductDetail(supabase, productId))
      } catch (error) {
        console.error('Error loading product:', error)
        setError('No se pudo cargar el producto. Intenta nuevamente.')
      } finally {
        setLoading(false)
      }
    }

    loadProduct()
  }, [productId])

  const selectedExtraItems = useMemo(
    () =>
      (product?.extras || [])
        .map((extra) => ({ ...extra, quantity: selectedExtras[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [product?.extras, selectedExtras],
  )

  const extrasTotal = selectedExtraItems.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const unitTotal = (product?.price || 0) + extrasTotal
  const total = unitTotal * quantity

  const updateExtra = (extraId: string, maxQuantity: number, nextQuantity: number) => {
    const quantity = Math.max(0, Math.min(maxQuantity, nextQuantity))
    setSelectedExtras((current) => {
      const next = { ...current }
      if (quantity === 0) delete next[extraId]
      else next[extraId] = quantity
      return next
    })
  }

  const handleAddToCart = () => {
    if (!product || !product.is_available) return

    const extrasLabel = selectedExtraItems
      .map((extra) => `${extra.name}${extra.quantity > 1 ? ` x${extra.quantity}` : ''}`)
      .join(', ')
    const optionsLabel = [`Sabor: ${selectedFlavor}`, extrasLabel ? `Extras: ${extrasLabel}` : '']
      .filter(Boolean)
      .join(' | ')

    addItem({
      productId: product.id,
      cartKey: `${product.id}:${selectedFlavor}:${selectedExtraItems
        .map((extra) => `${extra.id}x${extra.quantity}`)
        .sort()
        .join(',')}`,
      productName: product.name,
      price: unitTotal,
      quantity,
      image_url: product.image_url || '',
      optionsLabel,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
    })

    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  if (loading) {
    return <ClientPageLoader label="Cargando producto..." />
  }

  if (error || !product) {
    return (
      <div className="page-shell max-w-4xl py-12">
        <Button asChild variant="ghost" className="mb-6">
          <Link href="/shop">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Volver al catalogo
          </Link>
        </Button>
        {error ? (
          <ClientAlert variant="error">{error}</ClientAlert>
        ) : (
          <ClientEmptyState
            title="Producto no encontrado"
            description="No encontramos este producto en el catalogo."
            actionLabel="Volver al catalogo"
            actionHref="/shop"
          />
        )}
      </div>
    )
  }

  return (
    <div className="page-shell max-w-6xl py-10">
      <Button asChild variant="ghost" className="mb-6">
        <Link href="/shop">
          <ChevronLeft className="mr-2 h-4 w-4" />
          Volver al catalogo
        </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border bg-card shadow-xl shadow-primary/10">
            <div className="aspect-[4/3] bg-zinc-950">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 text-white">
                  Sin imagen
                </div>
              )}
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Detalle del producto</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-muted-foreground">Categoria</p>
                <p className="mt-1 font-semibold text-foreground">{product.category?.name || 'General'}</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-muted-foreground">Disponibilidad</p>
                <p className="mt-1 font-semibold text-foreground">
                  {product.is_available ? 'Disponible' : 'No disponible'}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-muted-foreground">Extras</p>
                <p className="mt-1 font-semibold text-foreground">{product.extras?.length || 0} configurados</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <div>
            {product.category?.name && (
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                {product.category.name}
              </p>
            )}
            <h1 className="mt-2 text-4xl font-black text-foreground">{product.name}</h1>
            {product.description && (
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                {product.description}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <p className="text-3xl font-black text-primary">S/. {product.price.toFixed(2)}</p>
              {product.discount_percent ? (
                <>
                  {product.original_price && (
                    <p className="text-lg text-muted-foreground line-through">
                      S/. {product.original_price.toFixed(2)}
                    </p>
                  )}
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-black text-amber-900">
                    -{Math.round(product.discount_percent)}%
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {!product.is_available && (
            <ClientAlert variant="error">Este producto no esta disponible por el momento.</ClientAlert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Personaliza tu pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h2 className="mb-3 text-sm font-semibold text-foreground">Sabor</h2>
                <div className="grid grid-cols-2 gap-2">
                  {PRODUCT_FLAVORS.map((flavor) => (
                    <button
                      key={flavor}
                      type="button"
                      onClick={() => setSelectedFlavor(flavor)}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                        selectedFlavor === flavor
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background hover:bg-muted'
                      }`}
                    >
                      {flavor}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-foreground">Extras disponibles</h2>
                  <span className="rounded-full border px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                    Opcional
                  </span>
                </div>
                <div className="space-y-2">
                  {(product.extras || []).length === 0 && (
                    <p className="rounded-lg border border-dashed bg-muted/30 px-3 py-4 text-sm text-muted-foreground">
                      Este producto no tiene extras configurados.
                    </p>
                  )}
                  {(product.extras || []).map((extra) => {
                    const quantity = selectedExtras[extra.id] || 0

                    return (
                      <div
                        key={extra.id}
                        className={`grid grid-cols-[52px_1fr_auto] items-center gap-3 rounded-xl border px-3 py-3 text-sm transition ${
                          quantity > 0
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background hover:bg-muted'
                        }`}
                      >
                        <div className="h-12 w-12 overflow-hidden rounded-lg border bg-muted">
                          {extra.image_url ? (
                            <img src={extra.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                              Extra
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold">{extra.name}</p>
                          {extra.description && (
                            <p className="line-clamp-1 text-xs text-muted-foreground">{extra.description}</p>
                          )}
                          <p className="text-muted-foreground">
                            {extra.price > 0 ? `+ S/. ${extra.price.toFixed(2)}` : 'Gratis'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {quantity > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => updateExtra(extra.id, extra.max_quantity, quantity - 1)}
                              aria-label={`Quitar ${extra.name}`}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                          )}
                          {quantity > 0 && <span className="w-6 text-center font-bold">{quantity}</span>}
                          <Button
                            type="button"
                            variant={quantity > 0 ? 'outline' : 'default'}
                            size="icon"
                            onClick={() => updateExtra(extra.id, extra.max_quantity, quantity + 1)}
                            disabled={quantity >= extra.max_quantity}
                            aria-label={`Agregar ${extra.name}`}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border p-3">
                <span className="font-semibold text-foreground">Cantidad</span>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                    disabled={quantity === 1}
                    aria-label="Reducir cantidad"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-8 text-center font-bold">{quantity}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setQuantity((current) => current + 1)}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="rounded-xl bg-secondary/40 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Precio unitario</span>
                  <span className="font-medium">S/. {unitTotal.toFixed(2)}</span>
                </div>
                {extrasTotal > 0 && (
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-muted-foreground">Extras</span>
                    <span className="font-medium">S/. {extrasTotal.toFixed(2)}</span>
                  </div>
                )}
                <div className="mt-2 flex justify-between text-lg font-black">
                  <span>Total</span>
                  <span className="text-primary">S/. {total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={!product.is_available}
                className="w-full bg-primary hover:bg-primary/90"
                size="lg"
              >
                {added ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Agregado al carrito
                  </>
                ) : (
                  <>
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    Agregar al carrito
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
