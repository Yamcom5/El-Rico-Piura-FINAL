'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BarChart3,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  Package,
  Percent,
  ShoppingCart,
  Tag,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Productos', icon: Package },
  { href: '/admin/categories', label: 'Categorias', icon: Tag },
  { href: '/admin/extras', label: 'Extras', icon: ListPlus },
  { href: '/admin/discounts', label: 'Descuentos', icon: Percent },
  { href: '/admin/orders', label: 'Ordenes', icon: ShoppingCart },
  { href: '/admin/customers', label: 'Clientes', icon: Users },
  { href: '/admin/reports', label: 'Reportes', icon: BarChart3 },
]

export function AdminShell({
  children,
  userEmail,
}: {
  children: ReactNode
  userEmail?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="flex h-screen bg-[#f8f3ea]">
      <aside
        className={`fixed left-0 top-0 z-40 h-full w-72 transform border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-transform duration-300 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col p-5">
          <Link href="/admin" className="mb-8 flex items-center gap-3 rounded-2xl bg-white/5 p-3 text-xl font-black">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sidebar-primary text-sm font-black text-sidebar-primary-foreground shadow">
              AD
            </div>
            <div>
              <span>Admin</span>
              <p className="text-xs font-semibold text-sidebar-foreground/55">El Rico Piura</p>
            </div>
          </Link>

          <nav className="flex-1 space-y-2">
            {ADMIN_LINKS.map((link) => {
              const Icon = link.icon
              const isActive =
                pathname === link.href || (link.href !== '/admin' && pathname.startsWith(`${link.href}/`))

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-black transition ${
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow'
                      : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon className="h-5 w-5" />
                  <span>{link.label}</span>
                </Link>
              )
            })}
          </nav>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-black text-red-200 transition hover:bg-red-500/10 hover:text-red-100"
            aria-label="Cerrar sesion de administrador"
          >
            <LogOut className="h-5 w-5" />
            <span>Cerrar sesion</span>
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b bg-card/90 px-4 py-3 backdrop-blur sm:px-6 md:justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden"
            aria-label={mobileMenuOpen ? 'Cerrar menu de administracion' : 'Abrir menu de administracion'}
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="max-w-[220px] truncate rounded-full border bg-card px-4 py-2 text-xs font-black text-muted-foreground shadow-sm sm:max-w-none">
            {userEmail}
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
