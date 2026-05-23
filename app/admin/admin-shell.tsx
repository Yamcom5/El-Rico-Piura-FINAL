'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  Tag,
  ShoppingCart,
  Users,
  BarChart3,
  Percent,
  ListPlus,
  LogOut,
  Menu,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="flex h-screen bg-background">
      <aside
        className={`fixed left-0 top-0 z-40 h-full w-64 transform border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-transform duration-300 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex flex-col h-full">
          <Link href="/admin" className="flex items-center gap-2 font-bold text-xl mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-primary text-sm font-black text-sidebar-primary-foreground shadow">
              AD
            </div>
            <span>Admin</span>
          </Link>

          <nav className="flex-1 space-y-2">
            {ADMIN_LINKS.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sidebar-foreground/75 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{link.label}</span>
                </Link>
              )
            })}
          </nav>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-200 transition hover:bg-red-500/10 hover:text-red-100"
            aria-label="Cerrar sesión de administrador"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Cerrar Sesion</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b bg-card/85 px-6 py-4 backdrop-blur md:justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden"
            aria-label={mobileMenuOpen ? 'Cerrar menú de administración' : 'Abrir menú de administración'}
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="w-5 h-5" />
          </Button>
          <div className="rounded-full border bg-card px-3 py-1 text-sm font-semibold text-muted-foreground">
            {userEmail}
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
