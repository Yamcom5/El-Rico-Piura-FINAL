import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileShell } from '@/components/v2/profile-shell'

// Auth-gated via redirect() — force-dynamic so the browser back button can't replay a stale
// cached render from before/after login (Next.js Router Cache would otherwise serve it).
export const dynamic = 'force-dynamic'

export default async function V2ProfileLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/profile')

  return <ProfileShell email={user.email ?? ''}>{children}</ProfileShell>
}
