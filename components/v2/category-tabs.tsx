'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { CatalogCategory } from '@/lib/v2/catalog'

type CategoryTabsProps = {
  categories: CatalogCategory[]
  selected: string
  onSelect: (categoryId: string) => void
}

export function CategoryTabs({ categories, selected, onSelect }: CategoryTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollState = () => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  useEffect(() => {
    updateScrollState()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)
    return () => {
      el.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [categories])

  const scrollByAmount = (direction: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: direction * 220, behavior: 'smooth' })
  }

  return (
    <div className="flex items-center gap-2">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Categorías anteriores"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-c)] bg-white text-[var(--brand-deep)] transition hover:border-[var(--brand)] sm:flex"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      <div
        ref={scrollRef}
        className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'none' }}
        role="tablist"
        aria-label="Categorías del menú"
      >
        {categories.map((category) => {
          const active = category.id === selected
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(category.id)}
              className={cn(
                'font-display shrink-0 rounded-full border px-5 py-2.5 text-sm font-bold uppercase tracking-wide transition',
                active
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                  : 'border-[var(--border-c)] bg-white text-[var(--brand-ink)] hover:border-[var(--brand)] hover:text-[var(--brand)]',
              )}
            >
              {category.name}
            </button>
          )
        })}
      </div>

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label="Más categorías"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-c)] bg-white text-[var(--brand-deep)] transition hover:border-[var(--brand)] sm:flex"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
