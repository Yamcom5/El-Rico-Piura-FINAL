'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Header } from '@/components/v2/header'
import { Footer } from '@/components/v2/footer'

/** /v2/admin has its own shell (sidebar, topbar) — skip the customer header/footer there. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const isAdmin = pathname?.startsWith('/v2/admin')

  // Next.js's client Router Cache doesn't revalidate on native back/forward (popstate) —
  // a route gated by a server-side redirect() can replay a stale cached RSC payload and
  // render blank instead of redirecting. Force a fresh server fetch on popstate so the
  // redirect (and any auth check) actually re-runs.
  useEffect(() => {
    const handlePopState = () => router.refresh()
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [router])

  if (isAdmin) return <>{children}</>

  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  )
}
