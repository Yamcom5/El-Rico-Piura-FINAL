'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LogOut, Menu, ReceiptText, ShoppingCart, User } from 'lucide-react'
import { HeaderProductSearch } from '@/components/header-product-search'
import { Button } from '@/components/ui/button'
import { useUser } from '@/hooks/use-user'
import { useCart } from '@/lib/cart-context'
import { createClient } from '@/lib/supabase/client'

export function Header() {
  const { user, loading } = useUser()
  const { items } = useCart()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Logout error:', err)
    }
    window.location.href = '/login'
  }

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const cartTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 shadow-sm shadow-primary/5 backdrop-blur-xl supports-[backdrop-filter]:bg-card/78">
      <div className="page-shell">
        <div className="flex h-16 items-center justify-between">
          <Link href="/shop" className="flex items-center gap-3 text-xl font-bold">
            <span className="brand-mark">RP</span>
            <span className="hidden text-foreground sm:inline">El Rico Piura</span>
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            <Link
              href="/menu"
              className={`text-sm font-semibold transition ${
                pathname === '/menu' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Menu
            </Link>
            {user && (
              <>
                <Link href="/orders" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
                  <ReceiptText className="h-4 w-4" />
                  Mis pedidos
                </Link>
                <Link href="/profile" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
                  <User className="h-4 w-4" />
                  Perfil
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <HeaderProductSearch />

            <Link href="/cart" className="relative">
              <Button
                variant={cartCount > 0 ? 'default' : 'outline'}
                size="sm"
                className={cartCount > 0 ? 'commerce-cta h-10 px-3 sm:px-4' : 'h-10 px-3 sm:px-4'}
                aria-label={`Ver carrito${cartCount > 0 ? ` (${cartCount} productos)` : ''}`}
              >
                <ShoppingCart className="h-5 w-5" />
                <span className="hidden sm:inline">Carrito</span>
                {cartCount > 0 && <span className="hidden font-black sm:inline">S/ {cartTotal.toFixed(2)}</span>}
                {cartCount > 0 && (
                  <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-black text-primary">
                    {cartCount}
                  </span>
                )}
              </Button>
            </Link>

            {loading ? (
              <div className="hidden h-9 w-32 animate-pulse rounded-lg bg-muted sm:block" />
            ) : !user ? (
              <div className="hidden gap-2 sm:flex">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Inicia sesion</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/sign-up">Registrate</Link>
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                aria-label="Cerrar sesion"
                title="Cerrar sesion"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden"
              aria-label={mobileMenuOpen ? 'Cerrar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-3 border-t py-4 md:hidden">
            <Link href="/menu" className="block py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
              Menu
            </Link>
            {user && (
              <>
                <Link href="/orders" className="block py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
                  Mis pedidos
                </Link>
                <Link href="/profile" className="block py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
                  Perfil
                </Link>
              </>
            )}
            {!loading && !user && (
              <div className="flex flex-col gap-2 pt-2">
                <Button asChild variant="outline" className="w-full">
                  <Link href="/login">Inicia sesion</Link>
                </Button>
                <Button asChild className="w-full">
                  <Link href="/sign-up">Registrate</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
