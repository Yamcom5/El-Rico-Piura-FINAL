'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  BarChart3,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  Package,
  Percent,
  ShoppingCart,
  ShieldCheck,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Productos', icon: Package },
  { href: '/admin/categories', label: 'Categorías', icon: Tag },
  { href: '/admin/extras', label: 'Extras', icon: ListPlus },
  { href: '/admin/discounts', label: 'Descuentos', icon: Percent },
  { href: '/admin/pickup-locations', label: 'Locales', icon: Store },
  { href: '/admin/orders', label: 'Órdenes', icon: ShoppingCart },
  { href: '/admin/customers', label: 'Clientes', icon: Users },
  { href: '/admin/reports', label: 'Reportes', icon: BarChart3 },
  { href: '/admin/audit', label: 'Auditoría', icon: ShieldCheck },
]

export function AdminShellV2({ children, userEmail, canAccessAudit }: {
  children: ReactNode
  userEmail: string
  canAccessAudit?: boolean
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    await createClient().auth.signOut()
    window.location.href = '/login'
  }

  return (
    <div className="flex min-h-screen bg-[var(--surface-2)]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-full w-72 -translate-x-full border-r border-white/10 bg-[var(--brand-deep)] text-white transition-transform duration-300 md:static md:translate-x-0',
          mobileOpen && 'translate-x-0',
        )}
      >
        <div className="flex h-full flex-col p-5">
          <div className="mb-8 flex items-center justify-between gap-3">
            <Link
              href="/admin"
              className="font-display flex flex-1 items-center gap-3 rounded-[var(--radius-v2)] bg-white/5 p-3 text-lg font-bold"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--brand)] text-sm font-bold">
                AD
              </span>
              <span>
                Admin
                <span className="block text-xs font-normal text-white/55">El Rico Piura</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-v2)] text-white/75 hover:bg-white/10 hover:text-white md:hidden"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1">
            {ADMIN_LINKS.filter((link) => link.href !== '/admin/audit' || canAccessAudit).map((link) => {
              const active = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(`${link.href}/`))
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={link.href === '/admin/audit' ? false : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-[var(--radius-v2)] px-4 py-2.5 text-sm font-bold transition',
                    active ? 'bg-[var(--brand)] text-white' : 'text-white/75 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              )
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 rounded-[var(--radius-v2)] px-4 py-2.5 text-sm font-bold text-[var(--status-cancelled)] transition hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--border-c)] bg-white px-4 py-3 sm:px-6 md:justify-end">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-deep)] md:hidden"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="max-w-[220px] truncate rounded-full border border-[var(--border-c)] px-4 py-2 text-xs font-bold text-[var(--muted)]">
            {userEmail}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
