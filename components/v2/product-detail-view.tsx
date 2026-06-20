'use client'

import Image from 'next/image'
import { ShoppingBag } from 'lucide-react'
import { Button } from '@/components/v2/ui/button'
import { CustomizerFields } from '@/components/v2/customizer-fields'
import { useProductCustomizer } from '@/lib/v2/use-product-customizer'
import type { ProductDetailV2 } from '@/lib/v2/catalog'

type ProductDetailViewProps = {
  product: ProductDetailV2
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const { flavor, setFlavor, extras, extraQuantities, setExtraQuantity, unitPrice, addToCart, justAdded } =
    useProductCustomizer(product)

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-v2)] bg-[var(--surface-2)]">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">El Rico Piura</div>
        )}
      </div>

      <div>
        {product.categoryName && (
          <p className="font-display mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">
            {product.categoryName}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl">{product.name}</h1>
        {product.description && <p className="mt-3 text-[var(--muted)]">{product.description}</p>}

        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[var(--brand-ink)]">S/ {product.price.toFixed(2)}</span>
          {product.original_price && (
            <span className="text-base text-[var(--muted-2)] line-through">S/ {product.original_price.toFixed(2)}</span>
          )}
        </div>

        <div className="mt-6 border-t border-[var(--border-c)] pt-6">
          <CustomizerFields
            flavor={flavor}
            onFlavorChange={setFlavor}
            extras={extras}
            extraQuantities={extraQuantities}
            onExtraChange={setExtraQuantity}
          />
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Total</p>
            <p className="text-xl font-bold text-[var(--brand-ink)]">S/ {unitPrice.toFixed(2)}</p>
          </div>
          <Button type="button" size="lg" variant={justAdded ? 'deep' : 'primary'} onClick={addToCart}>
            <ShoppingBag className="h-4 w-4" />
            {justAdded ? 'Agregado' : 'Agregar al carrito'}
          </Button>
        </div>
      </div>
    </div>
  )
}
