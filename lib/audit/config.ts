import 'server-only'
import { productionTarget } from './availability'

function parseOrigin(value?: string) {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
    return url
  } catch {
    return null
  }
}

function isLoopback(url: URL) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}

export function getAuditConfiguration() {
  const executionEnvironment = process.env.AUDIT_EXECUTION_ENV
  if (executionEnvironment !== 'local' && executionEnvironment !== 'demo') return null
  const app = parseOrigin(process.env.AUDIT_APP_ORIGIN)
  const storage = parseOrigin(process.env.AUDIT_STORAGE_URL)
  const originalProject = 'https://wlsgdsadtgmxcqkomyuv.supabase.co'
  const existingProject = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '')
  const storageKey = process.env.AUDIT_STORAGE_SERVICE_ROLE_KEY ??
    (storage?.origin === originalProject && existingProject === originalProject
      ? process.env.SUPABASE_SERVICE_ROLE_KEY : undefined)
  if (!app || !storage || !storageKey?.trim()) return null
  const validOrigins = executionEnvironment === 'local'
    ? isLoopback(app) && (isLoopback(storage) ||
        (storage.protocol === 'https:' && storage.hostname === 'wlsgdsadtgmxcqkomyuv.supabase.co'))
    : app.protocol === 'https:' && storage.protocol === 'https:'
  if (!validOrigins) return null

  const localTarget = parseOrigin(process.env.AUDIT_LOCAL_TARGET)
  if (process.env.AUDIT_LOCAL_TARGET && (executionEnvironment !== 'local' || !localTarget || !isLoopback(localTarget))) {
    return null
  }

  return {
    appOrigin: app.origin,
    storageOrigin: storage.origin,
    storageKey,
    executionEnvironment,
    version: process.env.VERCEL_GIT_COMMIT_SHA?.match(/^[a-f0-9]{7,40}$/i)?.[0] ?? null,
    target: localTarget ? { origin: localTarget.origin, environment: 'aislado' as const } : productionTarget,
  }
}

export function getObservedEnvironment() {
  return ['local', 'demo'].includes(process.env.AUDIT_EXECUTION_ENV ?? '') &&
    process.env.AUDIT_OBSERVED_ENVIRONMENT === 'produccion'
    ? 'produccion' as const : 'aislado' as const
}

export function allowsFullAudit() {
  return process.env.AUDIT_ALLOW_FULL_SCAN === 'true' && process.env.AUDIT_OBSERVED_VISIBILITY === 'complete'
}
