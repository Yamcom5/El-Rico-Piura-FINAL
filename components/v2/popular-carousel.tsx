'use client'

import { useCallback } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { CatalogProduct } from '@/lib/v2/catalog'

type PopularCarouselProps = {
  products: CatalogProduct[]
}

export function PopularCarousel({ products }: PopularCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: 'start', loop: false, dragFree: true })

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])

  if (products.length === 0) return null

  return (
    <div className="relative">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex gap-4">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/v2/product/${product.id}`}
              className="min-w-[200px] flex-[0_0_200px] overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white sm:flex-[0_0_240px]"
            >
              <div className="relative aspect-square bg-[var(--surface-2)]">
                {product.image_url ? (
                  <Image src={product.image_url} alt={product.name} fill sizes="240px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[var(--muted)]">
                    El Rico Piura
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="line-clamp-1 text-sm font-bold text-[var(--ink)]">{product.name}</p>
                <p className="mt-1 text-sm font-bold text-[var(--brand-ink)]">S/ {product.price.toFixed(2)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={scrollPrev}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-c)] text-[var(--brand-deep)] transition hover:bg-[var(--surface-2)]"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={scrollNext}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-c)] text-[var(--brand-deep)] transition hover:bg-[var(--surface-2)]"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
