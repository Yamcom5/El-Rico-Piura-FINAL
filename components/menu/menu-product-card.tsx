'use client'

import { useMemo, useState } from 'react'
import { Check, Heart, Plus, Sparkles } from 'lucide-react'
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
      <article className="group flex min-h-[440px] flex-col overflow-hidden rounded-[1.75rem] border border-[#b7ddd7]/65 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#75cfc4] hover:shadow-2xl hover:shadow-[#0f6f68]/20">
        <div className="relative aspect-[1.03/1] overflow-hidden bg-[#0b3e3b]">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_35%_20%,rgba(127,215,204,0.35),transparent_16rem),linear-gradient(135deg,#0b3e3b,#092f2d)] text-sm font-black text-white">
              El Rico Piura
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#061c1b]/72 via-[#061c1b]/10 to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-black text-[#0f6f68] shadow-lg shadow-black/10">
              Fresco
            </span>
            {discount > 0 && (
              <span className="rounded-full bg-primary px-3 py-1 text-xs font-black text-white shadow-lg shadow-black/15">
                -{discount}%
              </span>
            )}
          </div>

          {extras.length > 0 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#ffe35c] px-3 py-1 text-xs font-black text-[#2b170f] shadow-lg shadow-black/10">
              <Sparkles className="h-3.5 w-3.5" />
              {extras.length} extras
            </span>
          )}

          <button
            type="button"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#0f6f68] shadow-lg shadow-black/10 backdrop-blur transition hover:scale-105 hover:text-primary"
            aria-label={`Guardar ${product.name} como favorito`}
          >
            <Heart className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="min-w-0">
            <p className="mb-2 text-[11px] font-black uppercase tracking-[0.2em] text-[#0f6f68]">
              Cevicheria costera
            </p>
            <h3 className="line-clamp-2 min-h-[3.25rem] text-xl font-black leading-tight text-foreground">
              {product.name}
            </h3>
            {product.description && (
              <p className="mt-3 line-clamp-2 min-h-12 text-sm font-semibold leading-6 text-muted-foreground">
                {product.description}
              </p>
            )}
          </div>

          <div className="mt-auto pt-5">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Precio</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-3xl font-black leading-none text-primary">S/ {product.price.toFixed(2)}</span>
                  {product.original_price && (
                    <span className="text-sm font-bold text-muted-foreground line-through">
                      S/ {product.original_price.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
              <span className="rounded-full border border-[#b7ddd7] bg-[#eef9f6] px-3 py-1 text-xs font-black text-[#0f6f68]">
                Listo
              </span>
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className={`flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl text-base font-black shadow-xl transition hover:scale-[1.01] ${
                added
                  ? 'bg-[#0f6f68] text-white shadow-[#0f6f68]/20'
                  : 'bg-primary text-white shadow-primary/25 hover:bg-[#b91814]'
              }`}
              aria-label={`Agregar ${product.name} al carrito`}
            >
              {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {added ? 'Agregado' : 'Personalizar y pedir'}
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
