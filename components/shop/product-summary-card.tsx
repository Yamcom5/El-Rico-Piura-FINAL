'use client'

import { Button } from '@/components/ui/button'
import { Check, Eye, Plus, Sparkles } from 'lucide-react'
import Link from 'next/link'

interface ProductSummaryCardProps {
  id: string
  name: string
  description?: string
  price: number
  originalPrice?: number
  discount: number
  imageUrl?: string
  extrasCount?: number
  added: boolean
  onCustomize: () => void
}

export function ProductSummaryCard({
  id,
  name,
  description,
  price,
  originalPrice,
  discount,
  imageUrl,
  extrasCount = 0,
  added,
  onCustomize,
}: ProductSummaryCardProps) {
  return (
    <article className="group flex min-h-[430px] flex-col overflow-hidden rounded-[1.75rem] border border-[#b7ddd7]/65 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#75cfc4] hover:shadow-2xl hover:shadow-[#0f6f68]/20">
      <div className="relative aspect-[1.08/1] overflow-hidden bg-[#0b3e3b]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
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
        <div className="absolute bottom-3 left-3 right-3 rounded-2xl bg-white/[0.94] px-3 py-2 text-foreground shadow-xl shadow-black/10 backdrop-blur">
          <p className="line-clamp-1 text-xs font-black uppercase tracking-[0.16em] text-[#0f6f68]">Listo para pedir</p>
          <p className="line-clamp-1 text-sm font-black">
            {extrasCount > 0 ? `${extrasCount} extras disponibles` : 'Sabor a elegir'}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="min-w-0">
          <p className="mb-2 text-[11px] font-black uppercase tracking-[0.2em] text-[#0f6f68]">
            Sabor marino
          </p>
          <h3 className="line-clamp-2 min-h-[3.2rem] text-xl font-black leading-tight text-foreground">{name}</h3>
          {description && (
            <p className="mt-3 line-clamp-2 min-h-12 text-sm font-semibold leading-6 text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        <div className="mt-auto space-y-4 pt-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Precio</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-3xl font-black leading-none text-primary">S/ {price.toFixed(2)}</span>
                {discount > 0 && originalPrice && (
                  <span className="text-sm font-bold text-muted-foreground line-through">S/ {originalPrice.toFixed(2)}</span>
                )}
              </div>
            </div>
            <Button
              asChild
              type="button"
              size="icon"
              variant="outline"
              className="h-12 w-12 rounded-2xl border-[#b7ddd7] bg-[#eef9f6] text-[#0f6f68] hover:bg-[#0f6f68] hover:text-white"
              aria-label={`Ver detalle de ${name}`}
              title={`Ver detalle de ${name}`}
            >
              <Link href={`/product/${id}`}>
                <Eye className="h-5 w-5" />
              </Link>
            </Button>
          </div>

          <Button
            type="button"
            onClick={onCustomize}
            className="h-[3.25rem] w-full rounded-2xl bg-primary text-base font-black text-white shadow-xl shadow-primary/25 hover:bg-[#b91814]"
            aria-label={`Personalizar ${name}`}
          >
            {added ? <Check className="h-5 w-5" /> : extrasCount > 0 ? <Sparkles className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {added ? 'Agregado' : 'Personalizar y pedir'}
          </Button>
        </div>
      </div>
    </article>
  )
}
