const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g
const HTML_BRACKETS = /[<>]/g
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function sanitizeText(value: unknown, maxLength = 255) {
  if (typeof value !== 'string') return ''

  return value
    .replace(CONTROL_CHARS, '')
    .replace(HTML_BRACKETS, '')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeEmail(value: unknown) {
  return sanitizeText(value, 254).toLowerCase()
}

export function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value)
}

export function isValidUuid(value: unknown) {
  return typeof value === 'string' && UUID_PATTERN.test(value)
}

export function normalizeSafeImageUrl(value: unknown) {
  const rawUrl = sanitizeText(value, 2048)
  if (!rawUrl) return ''

  try {
    const url = new URL(rawUrl)
    const isHttps = url.protocol === 'https:'
    const isLocalHttp =
      url.protocol === 'http:' && ['localhost', '127.0.0.1', '::1'].includes(url.hostname)

    if (!isHttps && !isLocalHttp) return ''
    return url.toString()
  } catch {
    return ''
  }
}

export function safeInternalPath(value: unknown, fallback = '/') {
  if (typeof value !== 'string') return fallback

  const path = value.trim()
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(path)) return fallback

  return path
}
