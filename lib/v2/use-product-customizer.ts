'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import { useCartV2, type CartLineV2 } from '@/lib/v2/cart-context'
import type { CatalogExtra } from '@/lib/v2/catalog'

type CustomizableProduct = {
  id: string
  name: string
  price: number
  image_url?: string | null
  extras?: CatalogExtra[]
}

/** Flavor + extras selection state shared by the quick-add dialog and the product detail page. */
export function useProductCustomizer(product: CustomizableProduct) {
  const { addLine } = useCartV2()
  const [flavor, setFlavor] = useState(PRODUCT_FLAVORS[0])
  const [extraQuantities, setExtraQuantities] = useState<Record<string, number>>({})
  const [justAdded, setJustAdded] = useState(false)
  const justAddedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(justAddedTimer.current), [])

  const extras = product.extras ?? []

  const selectedExtras = useMemo(
    () =>
      extras
        .map((extra) => ({ ...extra, quantity: extraQuantities[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [extras, extraQuantities],
  )

  const extrasTotal = selectedExtras.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const unitPrice = product.price + extrasTotal

  const setExtraQuantity = (extra: CatalogExtra, nextQuantity: number) => {
    const quantity = Math.max(0, Math.min(extra.max_quantity, nextQuantity))
    setExtraQuantities((current) => {
      const next = { ...current }
      if (quantity === 0) delete next[extra.id]
      else next[extra.id] = quantity
      return next
    })
  }

  const addToCart = () => {
    const extrasLabel = selectedExtras
      .map((extra) => `${extra.name}${extra.quantity > 1 ? ` x${extra.quantity}` : ''}`)
      .join(', ')
    const optionsLabel = [`Sabor: ${flavor}`, extrasLabel ? `Extras: ${extrasLabel}` : '']
      .filter(Boolean)
      .join(' | ')
    const cartKey = `${product.id}:${flavor}:${selectedExtras
      .map((extra) => `${extra.id}x${extra.quantity}`)
      .sort()
      .join(',')}`

    const line: CartLineV2 = {
      cartKey,
      productId: product.id,
      productName: product.name,
      imageUrl: product.image_url,
      flavor,
      unitPrice,
      quantity: 1,
      optionsLabel,
      extras: selectedExtras.map((extra) => ({
        id: extra.id,
        name: extra.name,
        price: extra.price,
        quantity: extra.quantity,
      })),
    }

    addLine(line)
    setJustAdded(true)
    clearTimeout(justAddedTimer.current)
    justAddedTimer.current = setTimeout(() => setJustAdded(false), 1800)
  }

  return {
    flavor,
    setFlavor,
    extras,
    extraQuantities,
    selectedExtras,
    extrasTotal,
    unitPrice,
    setExtraQuantity,
    addToCart,
    justAdded,
  }
}
