import { Footer } from '@/components/footer'
import { Header } from '@/components/header'
import { AuthProvider } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/server'
import type { ReactNode } from 'react'

export default async function MenuLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <AuthProvider initialUser={user}>
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </AuthProvider>
  )
}
