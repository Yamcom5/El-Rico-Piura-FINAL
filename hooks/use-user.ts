import { useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { AuthContext } from '@/lib/auth-context'

export function useUser() {
  const auth = useContext(AuthContext)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  if (auth) {
    return auth
  }

  useEffect(() => {
    let mounted = true

    try {
      const supabase = createClient()

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
        if (!mounted) return
        setUser(session?.user ?? null)
        setLoading(false)
      })

      ;(async () => {
        try {
          const response = await fetch('/auth/session', {
            credentials: 'same-origin',
            cache: 'no-store',
          })
          const result = await response.json()

          if (!mounted) return

          if (result.user) {
            setUser(result.user)
            setLoading(false)
            return
          }

          const {
            data: { session },
          } = await supabase.auth.getSession()

          if (!mounted) return

          if (session?.user) {
            setUser(session.user)
            setLoading(false)
            return
          }

          const {
            data: { user },
          } = await supabase.auth.getUser()

          if (!mounted) return
          setUser(user)
          setLoading(false)
        } catch (err) {
          if (!mounted) return
          setError(err instanceof Error ? err : new Error('Unknown error'))
          setLoading(false)
        }
      })()

      return () => {
        mounted = false
        subscription?.unsubscribe()
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
      setLoading(false)
    }
  }, [])

  return { user, loading, error }
}
