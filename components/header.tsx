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

const navLinks = [
  { href: '/menu', label: 'Menu' },
  { href: '/shop', label: 'Shop' },
]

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
    <header className="sticky top-0 z-40 border-b border-[#b7ddd7]/55 bg-[#fffdf8]/92 shadow-sm shadow-[#0f6f68]/8 backdrop-blur-xl supports-[backdrop-filter]:bg-[#fffdf8]/84">
      <div className="page-shell">
        <div className="flex h-[4.5rem] items-center justify-between gap-3">
          <Link href="/menu" className="group flex min-w-0 items-center gap-3">
            <span className="brand-mark ring-2 ring-[#9bd8cf]/35 transition group-hover:scale-105">RP</span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-black leading-none text-foreground">El Rico Piura</span>
              <span className="hidden text-xs font-black uppercase tracking-[0.18em] text-[#0f6f68] sm:block">
                Cevicheria costera
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-2 rounded-full border border-[#d8efe9] bg-[#eef9f6] p-1 md:flex">
            {navLinks.map((link) => {
              const active = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm font-black transition ${
                    active
                      ? 'bg-[#0f6f68] text-white shadow-sm'
                      : 'text-[#315f58] hover:bg-white hover:text-foreground'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
            {user && (
              <>
                <Link
                  href="/orders"
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-black transition ${
                    pathname === '/orders' ? 'bg-[#0f6f68] text-white shadow-sm' : 'text-[#315f58] hover:bg-white hover:text-foreground'
                  }`}
                >
                  <ReceiptText className="h-4 w-4" />
                  Pedidos
                </Link>
                <Link
                  href="/profile"
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-black transition ${
                    pathname.startsWith('/profile') ? 'bg-[#0f6f68] text-white shadow-sm' : 'text-[#315f58] hover:bg-white hover:text-foreground'
                  }`}
                >
                  <User className="h-4 w-4" />
                  Perfil
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <HeaderProductSearch />

            <Link href="/cart" className="relative">
              <Button
                variant={cartCount > 0 ? 'default' : 'outline'}
                size="sm"
                className={
                  cartCount > 0
                    ? 'h-11 rounded-2xl bg-primary px-3 font-black text-white shadow-lg shadow-primary/20 hover:bg-primary/90 sm:px-4'
                    : 'h-11 rounded-2xl border-[#b7ddd7] bg-white/[0.85] px-3 font-black text-[#0f6f68] hover:bg-[#eef9f6] sm:px-4'
                }
                aria-label={`Ver carrito${cartCount > 0 ? ` (${cartCount} productos)` : ''}`}
              >
                <ShoppingCart className="h-5 w-5" />
                <span className="hidden sm:inline">Carrito</span>
                {cartCount > 0 && <span className="hidden sm:inline">S/ {cartTotal.toFixed(2)}</span>}
                {cartCount > 0 && (
                  <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-black text-primary">
                    {cartCount}
                  </span>
                )}
              </Button>
            </Link>

            {loading ? (
              <div className="hidden h-10 w-32 animate-pulse rounded-xl bg-muted sm:block" />
            ) : !user ? (
              <div className="hidden gap-2 lg:flex">
                <Button asChild variant="ghost" size="sm" className="h-10 rounded-xl font-black text-[#315f58]">
                  <Link href="/login">Inicia sesion</Link>
                </Button>
                <Button asChild size="sm" className="h-10 rounded-xl bg-[#0f6f68] font-black text-white hover:bg-[#0b5f59]">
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
                className="hidden rounded-xl text-[#315f58] hover:bg-[#eef9f6] sm:inline-flex"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl text-[#315f58] md:hidden"
              aria-label={mobileMenuOpen ? 'Cerrar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-[#d8efe9] py-4 md:hidden">
            {[...navLinks, ...(user ? [{ href: '/orders', label: 'Mis pedidos' }, { href: '/profile', label: 'Perfil' }] : [])].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block rounded-2xl bg-[#eef9f6] px-4 py-3 text-sm font-black text-[#315f58] hover:bg-white"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {!loading && !user && (
              <div className="grid gap-2 pt-2">
                <Button asChild variant="outline" className="h-11 w-full rounded-xl font-black">
                  <Link href="/login">Inicia sesion</Link>
                </Button>
                <Button asChild className="h-11 w-full rounded-xl bg-[#0f6f68] font-black text-white hover:bg-[#0b5f59]">
                  <Link href="/sign-up">Registrate</Link>
                </Button>
              </div>
            )}
            {user && (
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="h-11 w-full rounded-xl font-black text-primary"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Cerrar sesion
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
