import { createBrowserClient } from '@supabase/ssr'
import { requireSupabaseConfig } from './config'

let cachedClient: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  // Return cached client if available
  if (cachedClient) {
    return cachedClient
  }

  const { url, publishableKey } = requireSupabaseConfig()

  cachedClient = createBrowserClient(url, publishableKey)
  return cachedClient
}
