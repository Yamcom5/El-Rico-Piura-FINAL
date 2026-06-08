'use client'

import { useMemo, useState } from 'react'
import { Check, Heart, Plus } from 'lucide-react'
import { ProductCustomizerDialog } from '@/components/shop/product-customizer-dialog'
import { useCart } from '@/lib/cart-context'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import type { ProductExtraOption, ShopProduct } from '@/lib/products'

interface MenuProductCardProps {
  product: ShopProduct
}

export function MenuProductCard({ product }: MenuProductCardProps) {
  const { addItem } = useCart()
  const [open, setOpen] = useState(false)
  const [selectedFlavor, setSelectedFlavor] = useState(PRODUCT_FLAVORS[0])
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({})
  const [added, setAdded] = useState(false)

  const extras = product.extras || []
  const selectedExtraItems = useMemo(
    () =>
      extras
        .map((extra) => ({ ...extra, quantity: selectedExtras[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [extras, selectedExtras],
  )

  const extrasTotal = selectedExtraItems.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const total = product.price + extrasTotal
  const discount = Math.max(0, Math.round(product.discount_percent || 0))

  const updateExtra = (extra: ProductExtraOption, nextQuantity: number) => {
    const quantity = Math.max(0, Math.min(extra.max_quantity, nextQuantity))
    setSelectedExtras((current) => {
      const next = { ...current }
      if (quantity === 0) delete next[extra.id]
      else next[extra.id] = quantity
      return next
    })
  }

  const handleAddToCart = () => {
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
      price: total,
      quantity: 1,
      image_url: product.image_url || '',
      optionsLabel,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
    })

    setAdded(true)
    setOpen(false)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <>
      <article className="group flex min-h-[430px] flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10">
        <div className="relative aspect-[1.12/1] overflow-hidden bg-[#0f311f]">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f311f] to-[#174b31] text-sm font-black text-white">
              El Rico Piura
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          {discount > 0 && (
            <span className="absolute left-3 top-3 rounded bg-primary px-2 py-1 text-xs font-black text-white shadow">
              -{discount}%
            </span>
          )}
          <button
            type="button"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f5f35] shadow transition hover:scale-105 hover:text-primary"
            aria-label={`Guardar ${product.name} como favorito`}
          >
            <Heart className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-xl font-black leading-tight text-foreground">{product.name}</h3>
          </div>
          {product.description && (
            <p className="mt-3 line-clamp-2 min-h-11 text-sm leading-6 text-muted-foreground">
              {product.description}
            </p>
          )}

          <div className="mt-auto flex items-end justify-between gap-4 pt-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-end gap-2">
                <span className="text-2xl font-black leading-none text-foreground">S/ {product.price.toFixed(2)}</span>
                {product.original_price && (
                  <span className="text-sm font-bold text-muted-foreground line-through">
                    S/ {product.original_price.toFixed(2)}
                  </span>
                )}
              </div>
              {extras.length > 0 && (
                <p className="mt-2 text-xs font-bold text-muted-foreground">{extras.length} extras disponibles</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-3xl font-black text-[#1f5f35] shadow-lg transition hover:scale-105 hover:bg-primary hover:text-white"
              aria-label={`Agregar ${product.name} al carrito`}
            >
              {added ? <Check className="h-6 w-6" /> : <Plus className="h-7 w-7" />}
            </button>
          </div>
        </div>
      </article>

      <ProductCustomizerDialog
        open={open}
        onOpenChange={setOpen}
        name={product.name}
        price={product.price}
        discount={discount}
        imageUrl={product.image_url || undefined}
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
    </>
  )
}
