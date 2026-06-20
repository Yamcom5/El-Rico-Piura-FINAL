'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/**
 * Vmejorada cart state. Independent from lib/cart-context.tsx (different localStorage key:
 * "v2-cart" vs "cart") so the old frontend and /v2 don't fight over the same stored value
 * while both run in parallel during preview.
 */

export interface CartExtraSelection {
  id: string
  name: string
  price: number
  quantity: number
}

export interface CartLineV2 {
  cartKey: string
  productId: string
  productName: string
  imageUrl?: string | null
  flavor: string
  /** Product price (already discounted) + sum of selected extras, per single unit of this line. */
  unitPrice: number
  quantity: number
  optionsLabel: string
  extras: CartExtraSelection[]
}

interface CartContextV2Type {
  lines: CartLineV2[]
  count: number
  subtotal: number
  addLine: (line: CartLineV2) => void
  removeLine: (cartKey: string) => void
  setQuantity: (cartKey: string, quantity: number) => void
  clear: () => void
}

const STORAGE_KEY = 'v2-cart'

const CartContextV2 = createContext<CartContextV2Type | undefined>(undefined)

export function CartProviderV2({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLineV2[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        setLines(JSON.parse(stored))
      } catch {
        setLines([])
      }
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    }
  }, [lines, hydrated])

  const addLine = (line: CartLineV2) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.cartKey === line.cartKey)
      if (existing) {
        return prev.map((l) =>
          l.cartKey === line.cartKey ? { ...l, quantity: l.quantity + line.quantity } : l,
        )
      }
      return [...prev, line]
    })
  }

  const removeLine = (cartKey: string) => {
    setLines((prev) => prev.filter((l) => l.cartKey !== cartKey))
  }

  const setQuantity = (cartKey: string, quantity: number) => {
    if (quantity <= 0) {
      removeLine(cartKey)
      return
    }
    setLines((prev) => prev.map((l) => (l.cartKey === cartKey ? { ...l, quantity } : l)))
  }

  const clear = () => setLines([])

  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)

  return (
    <CartContextV2.Provider value={{ lines, count, subtotal, addLine, removeLine, setQuantity, clear }}>
      {children}
    </CartContextV2.Provider>
  )
}

export function useCartV2() {
  const ctx = useContext(CartContextV2)
  if (!ctx) throw new Error('useCartV2 must be used within CartProviderV2')
  return ctx
}
