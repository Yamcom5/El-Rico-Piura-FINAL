import type { ReactNode } from 'react'

type AuthCardProps = {
  eyebrow: string
  title: string
  subtitle?: string
  children: ReactNode
}

export function AuthCard({ eyebrow, title, subtitle, children }: AuthCardProps) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="font-display text-xs font-bold uppercase tracking-[0.3em] text-[var(--brand)]">{eyebrow}</p>
          <h1 className="mt-2 text-3xl sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-[var(--muted)]">{subtitle}</p>}
        </div>
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6 sm:p-8">{children}</div>
      </div>
    </main>
  )
}
