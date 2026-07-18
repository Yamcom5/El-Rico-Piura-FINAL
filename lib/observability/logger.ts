type LogLevel = 'info' | 'warn' | 'error'

type LogContext = {
  requestId?: string
  method?: string
  route?: string
  status?: number
  durationMs?: number
  message?: string
  data?: unknown
  [key: string]: unknown
}

const SERVICE = 'el-rico-piura'
const MAX_REQUEST_ID_LENGTH = 128
const MAX_STRING_LENGTH = 500
const MAX_DEPTH = 4
const MAX_ARRAY_ITEMS = 20
const MAX_OBJECT_KEYS = 40
const REDACTED = '[REDACTED]'

const SENSITIVE_KEY_PATTERN =
  /password|passwd|secret|token|authorization|cookie|apikey|api_key|service_role|card|cvv|sourceid|captcha|turnstile|resend|culqi|supabase_service_role|email|phone|address|direccion|street/i
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const PHONE_PATTERN = /(?<!\d)(?:\+?\d[\d\s().-]{7,}\d)(?!\d)/g

function isSafeRequestId(value: string) {
  return value.trim().length > 0 && value.length <= MAX_REQUEST_ID_LENGTH && !/[\r\n]/.test(value)
}

function normalizeString(value: string) {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(PHONE_PATTERN, REDACTED)
    .slice(0, MAX_STRING_LENGTH)
}

function isRequestLike(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const name = value.constructor?.name
  return name === 'Request' || name === 'Response' || name === 'Headers'
}

function sanitizeValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value == null) return value

  if (typeof value === 'string') return normalizeString(value)
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'symbol' || typeof value === 'function') return `[${typeof value}]`

  if (value instanceof Error) {
    return {
      name: normalizeString(value.name || 'Error'),
      message: normalizeString(value.message || 'Unexpected error'),
    }
  }

  if (isRequestLike(value)) return `[${value.constructor?.name}]`
  if (depth >= MAX_DEPTH) return '[MaxDepth]'

  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitizeValue(item, depth + 1, seen))
  }

  if (typeof value === 'object') {
    if (seen.has(value)) return '[Circular]'
    seen.add(value)

    const output: Record<string, unknown> = {}
    for (const [key, nestedValue] of Object.entries(value).slice(0, MAX_OBJECT_KEYS)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : sanitizeValue(nestedValue, depth + 1, seen)
    }
    return output
  }

  return '[Unsupported]'
}

export function createRequestId(request?: Request) {
  const incoming = request?.headers.get('x-request-id')
  if (incoming && isSafeRequestId(incoming)) return incoming
  return crypto.randomUUID()
}

export function measureDuration(startTime: number) {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  return Math.max(0, Math.round(now - startTime))
}

export function sanitizeLogData(data: unknown) {
  return sanitizeValue(data, 0, new WeakSet<object>())
}

function writeLog(level: LogLevel, event: string, context: LogContext) {
  const { data, message, ...rest } = context
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE,
    environment: process.env.NODE_ENV ?? 'development',
    event,
    ...(sanitizeLogData(rest) as Record<string, unknown>),
    message: normalizeString(message ?? event),
    ...(data === undefined ? {} : { data: sanitizeLogData(data) }),
  }

  const line = JSON.stringify(entry)
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.info(line)
}

export function logInfo(event: string, context: LogContext) {
  writeLog('info', event, context)
}

export function logWarn(event: string, context: LogContext) {
  writeLog('warn', event, context)
}

export function logError(event: string, context: LogContext) {
  writeLog('error', event, context)
}
