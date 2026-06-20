'use client'

import Image from 'next/image'
import { ShoppingBag } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/v2/ui/dialog'
import { Button } from '@/components/v2/ui/button'
import { CustomizerFields } from '@/components/v2/customizer-fields'
import type { CatalogProduct } from '@/lib/v2/catalog'
import type { useProductCustomizer } from '@/lib/v2/use-product-customizer'

type ProductCustomizerDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: CatalogProduct
  customizer: ReturnType<typeof useProductCustomizer>
}

export function ProductCustomizerDialog({ open, onOpenChange, product, customizer }: ProductCustomizerDialogProps) {
  const { flavor, setFlavor, extras, extraQuantities, setExtraQuantity, unitPrice, addToCart } = customizer

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-hidden p-0">
        <div className="relative h-36 shrink-0 overflow-hidden bg-[var(--brand-deep)]">
          {product.image_url && (
            <Image src={product.image_url} alt="" fill className="object-cover opacity-60" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-deep)] via-[var(--brand-deep)]/40 to-transparent" />
          <DialogTitle className="font-display absolute bottom-3 left-5 right-12 text-xl font-extrabold uppercase text-white">
            {product.name}
          </DialogTitle>
        </div>

        <div className="max-h-[55dvh] overflow-y-auto px-5 py-5">
          <CustomizerFields
            flavor={flavor}
            onFlavorChange={setFlavor}
            extras={extras}
            extraQuantities={extraQuantities}
            onExtraChange={setExtraQuantity}
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-c)] px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Total</p>
            <p className="text-lg font-bold text-[var(--brand-ink)]">S/ {unitPrice.toFixed(2)}</p>
          </div>
          <Button
            type="button"
            onClick={() => {
              addToCart()
              onOpenChange(false)
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            Agregar al carrito
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
