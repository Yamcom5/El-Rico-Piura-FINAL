'use client'

import { useEffect, useState } from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

/**
 * Fresh session hook for /v2 (no shared context yet — that lands with F4 auth pages).
 * Same cascade as the resolution already proven reliable elsewhere: /auth/session →
 * getSession() → getUser(), kept in sync afterwards via onAuthStateChange.
 */
export function useUserV2() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const supabase = createClient()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        if (!mounted) return
        setUser(session?.user ?? null)
        setLoading(false)
      },
    )

    ;(async () => {
      try {
        const response = await fetch('/auth/session', { credentials: 'same-origin', cache: 'no-store' })
        const result = await response.json()
        if (!mounted) return
        if (result.user) {
          setUser(result.user)
          setLoading(false)
          return
        }

        const { data: { session } } = await supabase.auth.getSession()
        if (!mounted) return
        if (session?.user) {
          setUser(session.user)
          setLoading(false)
          return
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!mounted) return
        setUser(user)
        setLoading(false)
      } catch {
        if (!mounted) return
        setLoading(false)
      }
    })()

    return () => {
      mounted = false
      subscription?.unsubscribe()
    }
  }, [])

  return { user, loading }
}
