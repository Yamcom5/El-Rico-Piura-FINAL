import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminShellV2 } from '@/components/v2/admin/admin-shell'
import { isAuditMember } from '@/lib/audit/membership'

// Auth-gated via redirect() — force-dynamic so the browser back button can't replay a stale
// cached render from before/after login (Next.js Router Cache would otherwise serve it).
export const dynamic = 'force-dynamic'

export default async function V2AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/admin')

  const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (error || profile?.role !== 'administrador') redirect('/')

  return (
    <AdminShellV2 userEmail={user.email ?? ''} canAccessAudit={isAuditMember(user.id, process.env.AUDIT_ALLOWED_USER_IDS)}>
      {children}
    </AdminShellV2>
  )
}
