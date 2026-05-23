'use client'

import { createClient } from '@/lib/supabase/client'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { createContext, useEffect, useState, type ReactNode } from 'react'

export interface AuthState {
  user: User | null
  loading: boolean
  error: Error | null
}

export const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode
  initialUser: User | null
}) {
  const [user, setUser] = useState<User | null>(initialUser)
  const [error] = useState<Error | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading: false, error }}>
      {children}
    </AuthContext.Provider>
  )
}
