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
import { CheckCircle2, Minus, Plus, ShoppingBag, Sparkles, Utensils } from 'lucide-react'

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
      <DialogContent className="grid h-[calc(100dvh-1rem)] max-h-[940px] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-3xl border-0 bg-card p-0 shadow-2xl sm:h-[min(92dvh,940px)] sm:max-w-4xl">
        <DialogHeader className="relative min-h-[220px] shrink-0 justify-end overflow-hidden bg-[#123d25] px-5 pb-5 pt-14 text-left text-white sm:min-h-[260px] sm:px-7 sm:pb-7">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-70"
            />
          ) : (
            <div className="menu-texture absolute inset-0" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/36 to-black/8" />
          <div className="relative z-10 max-w-2xl space-y-3">
            {discount > 0 && (
              <div className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-black text-secondary-foreground shadow-lg shadow-black/15">
                -{discount}% hoy
              </div>
            )}
            <DialogTitle className="text-3xl font-black uppercase leading-[0.98] text-white sm:text-5xl">{name}</DialogTitle>
            <DialogDescription className="max-w-lg text-sm font-semibold leading-6 text-white/86 sm:text-base">
              Elige sabor, suma extras y confirma el precio final antes de agregar.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto overscroll-contain bg-[#fff8ed] px-4 py-4 sm:px-6 sm:py-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-6">
            <div className="space-y-4">
              <PriceSummary price={price} selectedCount={selectedExtraItems.length} total={total} />
              <FlavorSelector selectedFlavor={selectedFlavor} onFlavorChange={onFlavorChange} />
              <ExtrasSelector extras={extras} selectedExtras={selectedExtras} onExtraChange={onExtraChange} />
            </div>
            <OrderTotal price={price} extrasTotal={extrasTotal} total={total} selectedFlavor={selectedFlavor} selectedCount={selectedExtraItems.length} />
          </div>
        </div>

        <DialogFooter className="grid shrink-0 grid-cols-1 gap-2 border-t bg-card/96 px-4 py-3 shadow-[0_-14px_34px_rgba(37,19,15,0.12)] backdrop-blur sm:grid-cols-[140px_1fr] sm:px-6 sm:py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-12 rounded-xl sm:w-32">
            Cancelar
          </Button>
          <Button onClick={onAddToCart} className="commerce-cta h-12 gap-2 text-base font-black sm:justify-center">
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
      <SummaryTile label="Extras" value={`${selectedCount} extras`} compact />
      <SummaryTile label="Total" value={`S/ ${total.toFixed(2)}`} emphasized />
    </div>
  )
}

function SummaryTile({
  label,
  value,
  emphasized = false,
  compact = false,
}: {
  label: string
  value: string
  emphasized?: boolean
  compact?: boolean
}) {
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${emphasized ? 'border-primary/20 bg-primary/10' : 'bg-card'}`}>
      <p className={`text-xs font-black uppercase tracking-[0.14em] ${emphasized ? 'text-primary' : 'text-muted-foreground'}`}>
        {label}
      </p>
      <p
        className={`mt-1 whitespace-nowrap font-black ${compact ? 'text-base' : 'text-lg'} ${
          emphasized ? 'text-primary' : 'text-foreground'
        }`}
      >
        {value}
      </p>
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
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-sm font-black text-foreground">
          <Utensils className="h-4 w-4 text-primary" />
          Sabor
        </h4>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-black text-muted-foreground">Elige 1</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {PRODUCT_FLAVORS.map((flavor) => (
          <button
            key={flavor}
            type="button"
            onClick={() => onFlavorChange(flavor)}
            className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-black transition ${
              selectedFlavor === flavor
                ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/15'
                : 'border-border bg-background hover:border-primary/35 hover:bg-secondary/40'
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
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-black text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Agranda tu combo
          </h4>
          <p className="mt-1 text-xs font-medium text-muted-foreground">Elige extras disponibles para este producto.</p>
        </div>
        <span className="rounded-full border bg-background px-2.5 py-1 text-xs font-black text-muted-foreground">
          Opcional
        </span>
      </div>
      <div className="space-y-2">
        {extras.length === 0 && (
          <p className="rounded-xl border border-dashed bg-background px-3 py-4 text-sm font-medium text-muted-foreground">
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
      className={`grid grid-cols-[56px_1fr] gap-3 rounded-2xl border px-3 py-3 text-sm transition sm:grid-cols-[60px_1fr_auto] sm:items-center ${
        quantity > 0 ? 'border-primary bg-primary/10 shadow-sm' : 'border-border bg-background hover:border-primary/40 hover:bg-secondary/20'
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
          <p className="font-black leading-tight text-foreground">{extra.name}</p>
          <p className="shrink-0 text-sm font-black text-primary sm:mt-1">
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
  selectedFlavor,
  selectedCount,
}: {
  price: number
  extrasTotal: number
  total: number
  selectedFlavor: string
  selectedCount: number
}) {
  return (
    <div className="sticky top-0 rounded-2xl border bg-card p-4 shadow-lg shadow-primary/10">
      <div className="mb-4 rounded-2xl bg-secondary/50 p-3">
        <p className="flex items-center gap-2 text-sm font-black text-foreground">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          Tu seleccion
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {selectedFlavor} · {selectedCount} extras
        </p>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Plato</span>
        <span className="font-black">S/ {price.toFixed(2)}</span>
      </div>
      {extrasTotal > 0 && (
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Extras</span>
          <span className="font-black">S/ {extrasTotal.toFixed(2)}</span>
        </div>
      )}
      <div className="mt-3 flex items-end justify-between border-t pt-3 text-lg font-black">
        <span>Total</span>
        <span className="text-2xl text-primary">S/ {total.toFixed(2)}</span>
      </div>
    </div>
  )
}
