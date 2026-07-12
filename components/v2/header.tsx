'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LogOut, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCartV2 } from '@/lib/v2/cart-context'
import { useUserV2 } from '@/lib/v2/use-user'
import { createClient } from '@/lib/supabase/client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/v2/ui/dropdown-menu'

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/menu', label: 'Menú' },
]

const HeaderSearch = dynamic(
  () => import('@/components/v2/header-search').then((module) => module.HeaderSearch),
  {
    ssr: false,
    loading: () => (
      <button
        type="button"
        disabled
        aria-label="Cargando busqueda"
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-deep)]"
      >
        <Search className="h-5 w-5" />
      </button>
    ),
  },
)

export function Header() {
  const pathname = usePathname()
  const { count } = useCartV2()
  const { user, loading } = useUserV2()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await createClient().auth.signOut()
    window.location.href = '/login'
  }

  const navLinks = user ? [...NAV_LINKS, { href: '/orders', label: 'Pedidos' }] : NAV_LINKS

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-c)] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-display text-lg font-extrabold tracking-wide text-[var(--brand-deep)]">
          EL RICO PIURA
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'font-display rounded-[var(--radius-v2)] px-4 py-2 text-sm font-bold uppercase tracking-wide transition',
                  active ? 'bg-[var(--brand)] text-white' : 'text-[var(--brand-ink)] hover:bg-[var(--surface-2)]',
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <HeaderSearch />

          <Link
            href="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-deep)] transition hover:bg-[var(--surface-2)]"
            aria-label={`Ver carrito${count > 0 ? ` (${count} productos)` : ''}`}
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {!loading && (
            <div className="hidden items-center gap-2 lg:flex">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Cuenta"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-ink)] transition hover:bg-[var(--surface-2)]"
                    >
                      <User className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="w-full">
                        <User className="h-4 w-4" />
                        Ir a perfil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="text-[var(--status-cancelled)]">
                      <LogOut className="h-4 w-4" />
                      Cerrar sesión
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href="/login"
                  className="font-display rounded-[var(--radius-v2)] px-4 py-2 text-sm font-bold uppercase tracking-wide text-[var(--brand-ink)] transition hover:bg-[var(--surface-2)]"
                >
                  Entrar
                </Link>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-deep)] md:hidden"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="overflow-hidden border-t border-[var(--border-c)] bg-[var(--brand-deep)] md:hidden">
            <div className="flex flex-col gap-1 px-4 py-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-display rounded-[var(--radius-v2)] px-4 py-3 text-sm font-bold uppercase tracking-wide text-white/90 transition hover:bg-white/10"
                >
                  {link.label}
                </Link>
              ))}

              {!loading && !user && (
                <div className="mt-2 grid gap-2 border-t border-white/10 pt-3">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="font-display rounded-[var(--radius-v2)] bg-white px-4 py-3 text-center text-sm font-bold uppercase tracking-wide text-[var(--brand-deep)]"
                  >
                    Iniciar sesión
                  </Link>
                  <Link
                    href="/sign-up"
                    onClick={() => setMobileOpen(false)}
                    className="font-display rounded-[var(--radius-v2)] border border-white/30 px-4 py-3 text-center text-sm font-bold uppercase tracking-wide text-white"
                  >
                    Registrarse
                  </Link>
                </div>
              )}

              {!loading && user && (
                <div className="mt-2 grid gap-2 border-t border-white/10 pt-3">
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="font-display flex items-center justify-center gap-2 rounded-[var(--radius-v2)] bg-white px-4 py-3 text-sm font-bold uppercase tracking-wide text-[var(--brand-deep)]"
                  >
                    <User className="h-4 w-4" />
                    Ir a perfil
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="font-display flex items-center justify-center gap-2 rounded-[var(--radius-v2)] border border-white/30 px-4 py-3 text-sm font-bold uppercase tracking-wide text-white"
                  >
                    <LogOut className="h-4 w-4" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
        </nav>
      )}
    </header>
  )
}
