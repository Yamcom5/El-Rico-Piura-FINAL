'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Plus, Sparkles } from 'lucide-react'
import { staggerItem } from '@/lib/v2/motion'
import { useProductCustomizer } from '@/lib/v2/use-product-customizer'
import { Button } from '@/components/v2/ui/button'
import { ProductCustomizerDialog } from '@/components/v2/product-customizer-dialog'
import type { CatalogProduct } from '@/lib/v2/catalog'

type ProductCardProps = {
  product: CatalogProduct
}

export function ProductCard({ product }: ProductCardProps) {
  const [open, setOpen] = useState(false)
  const customizer = useProductCustomizer(product)

  return (
    <motion.article
      variants={staggerItem}
      className="flex flex-col overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white transition hover:shadow-lg"
    >
      <Link href={`/v2/product/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-[var(--surface-2)]">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[var(--muted)]">
            El Rico Piura
          </div>
        )}
        {product.discount_percent > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-bold text-white">
            -{product.discount_percent}%
          </span>
        )}
        {product.extras.length > 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[var(--brand-ink)]">
            <Sparkles className="h-3.5 w-3.5" />
            {product.extras.length} extras
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-base font-bold text-[var(--ink)]">{product.name}</h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{product.description}</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <span className="text-lg font-bold text-[var(--brand-ink)]">S/ {product.price.toFixed(2)}</span>
            {product.original_price && (
              <span className="ml-2 text-sm text-[var(--muted-2)] line-through">
                S/ {product.original_price.toFixed(2)}
              </span>
            )}
          </div>
          <Button type="button" size="sm" variant={customizer.justAdded ? 'deep' : 'primary'} onClick={() => setOpen(true)}>
            {customizer.justAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {customizer.justAdded ? 'Agregado' : 'Agregar'}
          </Button>
        </div>
      </div>

      <ProductCustomizerDialog open={open} onOpenChange={setOpen} product={product} customizer={customizer} />
    </motion.article>
  )
}
