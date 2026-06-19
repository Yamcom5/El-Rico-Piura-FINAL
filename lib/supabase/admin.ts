import { createClient } from '@supabase/supabase-js'
import { requireSupabaseServiceRoleConfig } from './config'

export function createAdminClient() {
  const { url, serviceRoleKey } = requireSupabaseServiceRoleConfig()

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
