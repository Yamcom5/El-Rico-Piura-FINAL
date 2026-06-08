'use client'

import { ProductCustomizerDialog } from '@/components/shop/product-customizer-dialog'
import { ProductSummaryCard } from '@/components/shop/product-summary-card'
import { useCart } from '@/lib/cart-context'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import type { ProductExtraOption } from '@/lib/products'
import { useMemo, useState } from 'react'

interface ProductCardProps {
  id: string
  name: string
  description?: string
  price: number
  original_price?: number
  discount_percent?: number
  image_url?: string
  extras?: ProductExtraOption[]
}

export function ProductCard({
  id,
  name,
  description,
  price,
  original_price,
  discount_percent,
  image_url,
  extras = [],
}: ProductCardProps) {
  const { addItem } = useCart()
  const [open, setOpen] = useState(false)
  const [selectedFlavor, setSelectedFlavor] = useState(PRODUCT_FLAVORS[0])
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({})
  const [added, setAdded] = useState(false)

  const selectedExtraItems = useMemo(
    () =>
      extras
        .map((extra) => ({ ...extra, quantity: selectedExtras[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [extras, selectedExtras],
  )

  const extrasTotal = selectedExtraItems.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const total = price + extrasTotal
  const discount = Math.max(0, Math.round(discount_percent || 0))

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
      productId: id,
      cartKey: `${id}:${selectedFlavor}:${selectedExtraItems
        .map((extra) => `${extra.id}x${extra.quantity}`)
        .sort()
        .join(',')}`,
      productName: name,
      price: total,
      quantity: 1,
      image_url: image_url || '',
      optionsLabel,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
    })

    setAdded(true)
    setOpen(false)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <>
      <ProductSummaryCard
        id={id}
        name={name}
        description={description}
        price={price}
        originalPrice={original_price}
        discount={discount}
        imageUrl={image_url}
        extrasCount={extras.length}
        added={added}
        onCustomize={() => setOpen(true)}
      />
      <ProductCustomizerDialog
        open={open}
        onOpenChange={setOpen}
        name={name}
        price={price}
        discount={discount}
        imageUrl={image_url}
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
