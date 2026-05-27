'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import type { ProductExtraOption } from '@/lib/products'
import { Minus, Plus, ShoppingBag } from 'lucide-react'

type SelectedExtra = ProductExtraOption & { quantity: number }

interface ProductCustomizerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  price: number
  discount: number
  imageUrl?: string
  extras: ProductExtraOption[]
  selectedFlavor: string
  selectedExtras: Record<string, number>
  selectedExtraItems: SelectedExtra[]
  extrasTotal: number
  total: number
  onFlavorChange: (flavor: string) => void
  onExtraChange: (extra: ProductExtraOption, quantity: number) => void
  onAddToCart: () => void
}

export function ProductCustomizerDialog({
  open,
  onOpenChange,
  name,
  price,
  discount,
  imageUrl,
  extras,
  selectedFlavor,
  selectedExtras,
  selectedExtraItems,
  extrasTotal,
  total,
  onFlavorChange,
  onExtraChange,
  onAddToCart,
}: ProductCustomizerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid h-[calc(100dvh-2rem)] max-h-[860px] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="relative min-h-36 shrink-0 justify-end overflow-hidden bg-zinc-950 px-5 pb-5 pt-12 text-left text-white sm:min-h-44 sm:px-6 sm:pb-6 sm:pt-14">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/65 to-zinc-950/10" />
          <div className="relative z-10 space-y-2">
            {discount > 0 && (
              <div className="inline-flex rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-zinc-950">
                -{discount}% por categoría
              </div>
            )}
            <DialogTitle className="text-2xl font-black leading-tight text-white">{name}</DialogTitle>
            <DialogDescription className="max-w-md text-sm leading-6 text-zinc-100">
              Personaliza tu plato antes de enviarlo al carrito.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          <PriceSummary price={price} selectedCount={selectedExtraItems.length} total={total} />
          <FlavorSelector selectedFlavor={selectedFlavor} onFlavorChange={onFlavorChange} />
          <ExtrasSelector extras={extras} selectedExtras={selectedExtras} onExtraChange={onExtraChange} />
          <OrderTotal price={price} extrasTotal={extrasTotal} total={total} />
        </div>

        <DialogFooter className="grid shrink-0 grid-cols-1 gap-2 border-t bg-background/95 px-5 py-4 shadow-[0_-12px_30px_rgba(0,0,0,0.08)] sm:grid-cols-[auto_1fr] sm:px-6">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="sm:w-32">
            Cancelar
          </Button>
          <Button onClick={onAddToCart} className="gap-2 sm:justify-center">
            <ShoppingBag className="h-4 w-4" />
            Agregar - S/ {total.toFixed(2)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PriceSummary({
  price,
  selectedCount,
  total,
}: {
  price: number
  selectedCount: number
  total: number
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <SummaryTile label="Plato" value={`S/ ${price.toFixed(2)}`} />
      <SummaryTile label="Extras" value={`${selectedCount} seleccionados`} />
      <SummaryTile label="Total" value={`S/ ${total.toFixed(2)}`} emphasized />
    </div>
  )
}

function SummaryTile({ label, value, emphasized = false }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${emphasized ? 'bg-primary/10' : 'bg-background'}`}>
      <p className={`text-xs font-semibold uppercase ${emphasized ? 'text-primary' : 'text-muted-foreground'}`}>
        {label}
      </p>
      <p className={`mt-1 text-base font-black ${emphasized ? 'text-primary' : 'text-foreground'}`}>{value}</p>
    </div>
  )
}

function FlavorSelector({
  selectedFlavor,
  onFlavorChange,
}: {
  selectedFlavor: string
  onFlavorChange: (flavor: string) => void
}) {
  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Sabor</h4>
        <span className="text-xs font-medium text-muted-foreground">Elige 1</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {PRODUCT_FLAVORS.map((flavor) => (
          <button
            key={flavor}
            type="button"
            onClick={() => onFlavorChange(flavor)}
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
  )
}

function ExtrasSelector({
  extras,
  selectedExtras,
  onExtraChange,
}: {
  extras: ProductExtraOption[]
  selectedExtras: Record<string, number>
  onExtraChange: (extra: ProductExtraOption, quantity: number) => void
}) {
  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-foreground">Agranda tu combo</h4>
          <p className="mt-1 text-xs text-muted-foreground">Elige extras disponibles para este producto.</p>
        </div>
        <span className="rounded-full border bg-background px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          Opcional
        </span>
      </div>
      <div className="space-y-2">
        {extras.length === 0 && (
          <p className="rounded-lg border border-dashed bg-background px-3 py-4 text-sm text-muted-foreground">
            Este producto no tiene extras configurados.
          </p>
        )}
        {extras.map((extra) => (
          <ExtraOption
            key={extra.id}
            extra={extra}
            quantity={selectedExtras[extra.id] || 0}
            onExtraChange={onExtraChange}
          />
        ))}
      </div>
    </div>
  )
}

function ExtraOption({
  extra,
  quantity,
  onExtraChange,
}: {
  extra: ProductExtraOption
  quantity: number
  onExtraChange: (extra: ProductExtraOption, quantity: number) => void
}) {
  return (
    <div
      className={`grid grid-cols-[56px_1fr] gap-3 rounded-xl border px-3 py-3 text-sm transition sm:grid-cols-[60px_1fr_auto] sm:items-center ${
        quantity > 0 ? 'border-primary bg-primary/10 shadow-sm' : 'border-border bg-background hover:border-primary/40 hover:bg-background'
      }`}
    >
      <div className="h-14 w-14 overflow-hidden rounded-xl border bg-muted sm:h-16 sm:w-16">
        {extra.image_url ? (
          <img src={extra.image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">Extra</div>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2 sm:block">
          <p className="font-semibold leading-tight text-foreground">{extra.name}</p>
          <p className="shrink-0 text-sm font-semibold text-primary sm:mt-1">
            {extra.price > 0 ? `+ S/ ${extra.price.toFixed(2)}` : 'Gratis'}
          </p>
        </div>
        {extra.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{extra.description}</p>}
      </div>
      {quantity > 0 ? (
        <ExtraQuantityControls
          extra={extra}
          quantity={quantity}
          onDecrease={() => onExtraChange(extra, quantity - 1)}
          onIncrease={() => onExtraChange(extra, quantity + 1)}
        />
      ) : (
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="col-span-2 h-10 w-full rounded-xl border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground sm:col-span-1 sm:w-10"
          onClick={() => onExtraChange(extra, 1)}
          aria-label={`Agregar ${extra.name}`}
        >
          <Plus className="h-5 w-5" />
        </Button>
      )}
    </div>
  )
}

function ExtraQuantityControls({
  extra,
  quantity,
  onDecrease,
  onIncrease,
}: {
  extra: ProductExtraOption
  quantity: number
  onDecrease: () => void
  onIncrease: () => void
}) {
  return (
    <div className="col-span-2 flex items-center justify-end rounded-xl border bg-background p-1 sm:col-span-1">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-9 w-9 rounded-lg text-primary hover:bg-primary hover:text-primary-foreground"
        onClick={onDecrease}
        aria-label={`Quitar ${extra.name}`}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span className="w-10 text-center font-black">{quantity}</span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-9 w-9 rounded-lg text-primary hover:bg-primary hover:text-primary-foreground"
        onClick={onIncrease}
        aria-label={`Agregar ${extra.name}`}
        disabled={quantity >= extra.max_quantity}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}

function OrderTotal({
  price,
  extrasTotal,
  total,
}: {
  price: number
  extrasTotal: number
  total: number
}) {
  return (
    <div className="rounded-xl border bg-background p-4">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Plato</span>
        <span className="font-semibold">S/ {price.toFixed(2)}</span>
      </div>
      {extrasTotal > 0 && (
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Extras</span>
          <span className="font-semibold">S/ {extrasTotal.toFixed(2)}</span>
        </div>
      )}
      <div className="mt-3 flex justify-between border-t pt-3 text-lg font-black">
        <span>Total</span>
        <span className="text-primary">S/ {total.toFixed(2)}</span>
      </div>
    </div>
  )
}
