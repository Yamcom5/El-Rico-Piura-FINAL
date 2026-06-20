'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Lock, LogOut, MapPin, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

const PROFILE_LINKS = [
  { href: '/v2/profile', label: 'Datos personales', icon: User },
  { href: '/v2/profile/addresses', label: 'Direcciones', icon: MapPin },
  { href: '/v2/profile/password', label: 'Seguridad', icon: Lock },
]

export function ProfileShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname()

  const handleLogout = async () => {
    await createClient().auth.signOut()
    window.location.href = '/v2/login'
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">Cuenta</p>
          <h1 className="mt-2 text-3xl sm:text-4xl">Mi cuenta</h1>
        </div>
        <div className="rounded-[var(--radius-v2)] bg-[var(--brand-deep)] px-4 py-3 text-white">
          <p className="text-xs uppercase tracking-wide text-white/70">Sesión activa</p>
          <p className="text-sm font-bold">{email}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav className="space-y-1 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-3">
            {PROFILE_LINKS.map((link) => {
              const active = pathname === link.href
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'flex items-center gap-3 rounded-[var(--radius-v2)] px-4 py-3 text-sm font-bold transition',
                    active ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink)] hover:bg-[var(--surface-2)]',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              )
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-[var(--radius-v2)] px-4 py-3 text-sm font-bold text-[var(--status-cancelled)] transition hover:bg-[var(--status-cancelled)]/10"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </nav>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </main>
  )
}
