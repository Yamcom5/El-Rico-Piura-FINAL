const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL

const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.SUPABASE_ANON_KEY

export function getSupabaseConfig() {
  return {
    url: supabaseUrl,
    publishableKey: supabasePublishableKey,
    isConfigured: Boolean(supabaseUrl && supabasePublishableKey),
  }
}

export function requireSupabaseConfig() {
  const config = getSupabaseConfig()

  if (!config.isConfigured || !config.url || !config.publishableKey) {
    throw new Error(
      'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    )
  }

  return {
    url: config.url,
    publishableKey: config.publishableKey,
  }
}

export function requireSupabaseServiceRoleConfig() {
  const url = supabaseUrl
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing Supabase service role configuration. Set SUPABASE_SERVICE_ROLE_KEY server-side.',
    )
  }

  return {
    url,
    serviceRoleKey,
  }
}
