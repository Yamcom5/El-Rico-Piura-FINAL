'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useUser } from '@/hooks/use-user'
import { createClient } from '@/lib/supabase/client'
import { Lock, LogOut, Loader2, MapPin, ReceiptText, User } from 'lucide-react'

const PROFILE_LINKS = [
  { href: '/profile', label: 'Datos personales', icon: User },
  { href: '/profile/addresses', label: 'Direcciones', icon: MapPin },
  { href: '/profile/password', label: 'Seguridad', icon: Lock },
]

export default function ProfileLayout({
  children,
}: {
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, loading } = useUser()

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [loading, user, router])

  if (loading) {
    return (
      <div className="menu-stage flex min-h-[420px] items-center justify-center px-4">
        <div className="rounded-2xl border border-[#ead2bb] bg-white p-6 shadow-sm">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">Cargando tu cuenta...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="menu-stage">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[28px] border border-[#ead2bb] bg-[#fffaf2] shadow-[0_18px_45px_rgba(49,24,10,0.1)]">
          <div className="grid gap-0 lg:grid-cols-[1fr_360px]">
            <div className="p-6 sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.32em] text-primary">
                Cuenta
              </p>
              <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground sm:text-5xl">
                Mi cuenta
              </h1>
              <p className="mt-4 max-w-2xl text-sm font-semibold text-muted-foreground">
                Administra tus datos, direcciones frecuentes y seguridad para pedir mas rapido.
              </p>
            </div>
            <div className="border-t bg-[#1f6b36] p-6 text-white lg:border-l lg:border-t-0">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c8f000] text-[#1f2b12]">
                  <ReceiptText className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/60">
                    Sesion activa
                  </p>
                  <p className="truncate text-sm font-black">{user.email}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[290px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[24px] border border-[#ead2bb] bg-white p-3 shadow-sm">
              <nav className="space-y-2">
                {PROFILE_LINKS.map((link) => {
                  const Icon = link.icon
                  const isActive = pathname === link.href

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-black transition ${
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-foreground hover:bg-[#fff4d7]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{link.label}</span>
                    </Link>
                  )
                })}
              </nav>
              <div className="mt-3 border-t border-[#ead2bb] pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleLogout}
                  className="h-12 w-full justify-start rounded-2xl px-4 font-black text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <LogOut className="mr-3 h-5 w-5" />
                  Cerrar sesion
                </Button>
              </div>
            </div>
          </aside>

          <main className="min-w-0">{children}</main>
        </div>
      </section>
    </div>
  )
}
