import 'server-only'
import { cache } from 'react'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isAuditMember } from './membership'

export const getAuditAccess = cache(async () => {
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return { kind: 'unauthenticated' } as const
    if (!isAuditMember(user.id, process.env.AUDIT_ALLOWED_USER_IDS)) return { kind: 'forbidden' } as const
    return { kind: 'allowed', userId: user.id } as const
  } catch {
    return { kind: 'unauthenticated' } as const
  }
})

export async function requireAuditPage() {
  const access = await getAuditAccess()
  if (access.kind === 'unauthenticated') redirect('/login?redirectTo=/admin/audit')
  if (access.kind === 'forbidden') notFound()
}
