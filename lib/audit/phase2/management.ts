import { z } from 'zod'
import type { ObservationDraft } from './types'

type SourceOptions = {
  environment: 'aislado' | 'produccion'
  signal: AbortSignal
}

const bool = z.boolean().nullish()
const authenticationSchema = z.object({
  minimumLength: z.number().int().positive().max(1024).nullish(),
  leakedPasswordProtection: bool,
  emailConfirmation: bool,
  captcha: bool,
  reauthentication: bool,
  mfaTotp: bool,
  rateLimit: z.object({
    kind: z.enum(['global', 'instance']),
    attempts: z.number().int().positive().max(10_000_000),
  }).strict().nullish(),
}).strict()

type AuthPolicy = z.infer<typeof authenticationSchema>
const authReference = 'https://supabase.com/docs/guides/auth/password-security'
export const deploymentOrigin = 'https://el-rico-piura-final-smkc.vercel.app'

function localHttp(url: URL) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}

function parseAllowedUrl(value: string | undefined, environment: SourceOptions['environment']) {
  try {
    const url = new URL(value ?? '')
    if (url.username || url.password || url.search || url.hash) return undefined
    return (environment === 'aislado' ? localHttp(url) : url.protocol === 'https:') ? url : undefined
  } catch {
    return undefined
  }
}

async function responseJson(
  url: URL,
  options: SourceOptions,
  token: string | undefined,
  request: typeof fetch,
  limit: number,
): Promise<unknown> {
  try {
    const response = await request(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(5000)]),
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok || !response.body || !response.headers.get('content-type')?.startsWith('application/json')) {
      await response.body?.cancel()
      return undefined
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    let body = ''
    try {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        bytes += chunk.value.byteLength
        if (bytes > limit) {
          await reader.cancel()
          return undefined
        }
        body += decoder.decode(chunk.value, { stream: true })
      }
      return JSON.parse(body + decoder.decode())
    } finally {
      reader.releaseLock()
    }
  } catch {
    return undefined
  }
}

export async function loadAuthPolicy(
  options: SourceOptions,
  input: string | undefined,
  token: string | undefined,
  request = fetch,
) {
  const tokenForProject = process.env.AUDIT_SUPABASE_AUTH_READ_TOKEN ?? process.env.AUDIT_SUPABASE_READ_TOKEN
  const direct = options.environment === 'produccion' && !input && tokenForProject &&
    process.env.AUDIT_SUPABASE_PROJECT_REF === 'wlsgdsadtgmxcqkomyuv'
  const url = direct
    ? new URL('https://api.supabase.com/v1/projects/wlsgdsadtgmxcqkomyuv/config/auth')
    : parseAllowedUrl(input, options.environment)
  if (!url) return undefined
  const raw = await responseJson(url, options, direct ? tokenForProject : token, request, direct ? 512_000 : 128_000)
  const projected = direct && raw && typeof raw === 'object' ? {
    minimumLength: (raw as Record<string, unknown>).password_min_length,
    leakedPasswordProtection: (raw as Record<string, unknown>).password_hibp_enabled,
    emailConfirmation: typeof (raw as Record<string, unknown>).mailer_autoconfirm === 'boolean'
      ? (raw as Record<string, unknown>).mailer_autoconfirm === false : undefined,
    captcha: (raw as Record<string, unknown>).security_captcha_enabled,
    mfaTotp: (raw as Record<string, unknown>).mfa_totp_enroll_enabled,
  } : raw
  const parsed = authenticationSchema.safeParse(projected)
  return parsed.success ? parsed.data : undefined
}

const accessEvidenceSchema = z.object({
  observedAt: z.string().datetime(),
  allowedAuditor: z.boolean(),
  deniedOutsideList: z.boolean(),
  deniedAnonymous: z.boolean(),
  deniedOtherOwner: z.boolean().optional(),
}).strict()

export async function loadIsolatedAccessTests(
  options: SourceOptions,
  input: string | undefined,
  token: string | undefined,
  request = fetch,
): Promise<ObservationDraft> {
  const pending: ObservationDraft = {
    id: 'isolated-access-tests', title: 'Pruebas de acceso con usuarios sintéticos', source: 'test', status: 'pendiente',
    criterion: 'Una ejecución verificable en aislamiento acredita acceso propio y denegación de usuarios sin autorización.',
    evidence: 'La auditoría no modifica usuarios. Falta un resultado de pruebas emitido por el entorno aislado.',
    coverage: 'La verificación del servidor de Auth requiere una pila local completa de Supabase.',
  }
  if (options.environment !== 'aislado') return pending
  const url = parseAllowedUrl(input, options.environment)
  if (!url) return pending
  const result = accessEvidenceSchema.safeParse(await responseJson(url, options, token, request, 4000))
  if (!result.success) return pending
  const proof = result.data
  const failed = !proof.allowedAuditor || !proof.deniedOutsideList || !proof.deniedAnonymous || proof.deniedOtherOwner === false
  return {
    ...pending,
    status: failed ? 'no-conforme' : proof.deniedOtherOwner === true ? 'conforme' : 'parcial',
    evidence: `Pruebas sintéticas ejecutadas el ${proof.observedAt}. ${proof.deniedOtherOwner === undefined ? 'La separación entre propietarios queda pendiente.' : 'Se incluyó la separación entre propietarios.'}`,
    coverage: 'Sesión sintética y acceso al Centro. No acredita políticas del servidor de Supabase Auth.',
    metrics: [
      { label: 'Auditor autorizado', value: proof.allowedAuditor ? 'Acceso permitido' : 'Fallo de acceso' },
      { label: 'Administrador fuera de la lista', value: proof.deniedOutsideList ? 'Acceso denegado' : 'Fallo de aislamiento' },
      { label: 'Solicitud anónima', value: proof.deniedAnonymous ? 'Acceso denegado' : 'Fallo de aislamiento' },
    ],
  }
}

export function authenticationControls(policy?: AuthPolicy): ObservationDraft[] {
  const optional = [
    ['leaked-passwords', 'Protección contra contraseñas filtradas', policy?.leakedPasswordProtection],
    ['email-confirmation', 'Confirmación de correo', policy?.emailConfirmation],
    ['auth-captcha', 'CAPTCHA en Auth', policy?.captcha],
    ['auth-reauthentication', 'Reautenticación para cambio de contraseña', policy?.reauthentication],
  ] as const
  const minimum = policy?.minimumLength
  return [
    {
      id: 'password-length', title: 'Longitud mínima de contraseña', source: 'auth',
      status: minimum == null ? 'pendiente' : minimum >= 8 ? 'conforme' : 'no-conforme',
      criterion: 'Al menos 8 caracteres en la política del servidor. Es el umbral adoptado por esta auditoría y no una exigencia de ISO/IEC 27001.',
      evidence: minimum == null ? 'La configuración efectiva de Auth no está disponible.' : `Auth informa ${minimum} caracteres como mínimo.`,
      reference: authReference,
    },
    ...optional.map(([id, title, value]): ObservationDraft => ({
      id, title, source: 'auth', status: value == null ? 'pendiente' : value ? 'conforme' : 'no-conforme',
      criterion: 'El control está habilitado en la configuración efectiva de Auth.',
      evidence: value == null ? 'No se recibió un valor autorizado.' : `La configuración observada informa que está ${value ? 'habilitado' : 'deshabilitado'}.`,
      reference: authReference,
    })),
    {
      id: 'auth-mfa', title: 'Métodos de MFA', source: 'auth', status: 'pendiente',
      criterion: 'Inventariar los métodos disponibles. La obligatoriedad requiere una política aprobada.',
      evidence: policy?.mfaTotp == null
        ? 'No se pudo confirmar la configuración.'
        : `TOTP ${policy.mfaTotp ? 'habilitado' : 'deshabilitado'} en la configuración observada.`,
      reference: authReference,
    },
    {
      id: 'auth-attempts', title: 'Control de intentos de autenticación', source: 'auth',
      status: policy?.rateLimit?.kind === 'global' ? 'conforme' : 'parcial',
      criterion: 'Debe existir un límite de servidor efectivo entre instancias.',
      evidence: policy?.rateLimit
        ? `Límite configurado como ${policy.rateLimit.kind === 'global' ? 'compartido' : 'local a una instancia'} (${policy.rateLimit.attempts} intentos declarados).`
        : 'El login contiene un limitador en memoria por instancia. No hay evidencia autorizada de un límite compartido.',
      reference: 'https://supabase.com/docs/guides/auth/rate-limits',
    },
  ]
}

const advisorResponse = z.object({
  lints: z.array(z.object({
    name: z.string().regex(/^[a-z0-9_]+$/).max(100),
    level: z.enum(['ERROR', 'WARN', 'INFO']),
    count: z.number().int().nonnegative().optional(),
  })).max(500),
})

export async function loadSecurityAdvisor(
  options: SourceOptions,
  project: string | undefined,
  token: string | undefined,
  request = fetch,
) {
  if (options.environment !== 'produccion' || !project || !/^[a-z0-9]{20}$/.test(project) || !token) return undefined
  const url = new URL(`https://api.supabase.com/v1/projects/${project}/advisors/security`)
  const result = advisorResponse.safeParse(await responseJson(url, options, token, request, 260_000))
  return result.success ? result.data.lints : undefined
}

function directive(csp: string, name: string) {
  return csp.split(';').map((part) => part.trim().split(/\s+/)).find(([key]) => key.toLowerCase() === name)?.slice(1)
}

export function headerControls(headers: Headers, url: string, responseStatus = 200): ObservationDraft[] {
  const csp = headers.get('content-security-policy') ?? ''
  const sources = directive(csp, 'frame-ancestors')
  const cspProtectsFrames = !!sources?.length && sources.every((source) => source === "'none'" || source === "'self'")
  const xFrame = headers.get('x-frame-options')?.trim().toUpperCase()
  const script = directive(csp, 'script-src') ?? directive(csp, 'default-src')
  const broadScript = script?.some((value) => ["'unsafe-inline'", "'unsafe-eval'", '*', 'http:', 'https:'].includes(value))
  const protectedFrames = sources ? cspProtectsFrames : xFrame === 'DENY' || xFrame === 'SAMEORIGIN'
  const referrer = headers.get('referrer-policy')?.split(',').at(-1)?.trim()
  const permissions = headers.get('permissions-policy') ?? ''
  const hsts = headers.get('strict-transport-security') ?? ''
  const maxAge = Number(hsts.match(/(?:^|;)\s*max-age\s*=\s*(\d+)/i)?.[1] ?? 0)
  const restrictedPermissions = ['camera', 'microphone', 'geolocation'].filter((name) =>
    permissions.split(',').some((rule) => rule.replace(/\s+/g, '') === `${name}=()`))
  const entries = [
    ['http-csp', 'Content-Security-Policy', !!script?.length && !broadScript && cspProtectsFrames, !!csp, 'Política aplicada con directivas restrictivas para scripts y frame-ancestors.',
      !csp ? 'Cabecera ausente.' : broadScript ? 'La política contiene fuentes de scripts amplias o permite ejecución inline/eval.' : 'Se evaluaron las directivas efectivas para scripts y marcos.'],
    ['http-frames', 'Protección contra embebido', protectedFrames, false,
      'frame-ancestors restrictivo o X-Frame-Options DENY/SAMEORIGIN.', 'Se evaluó CSP junto con X-Frame-Options.'],
    ['http-nosniff', 'X-Content-Type-Options', headers.get('x-content-type-options')?.trim().toLowerCase() === 'nosniff', false,
      'El valor efectivo es nosniff.', 'Se verificó el valor de la cabecera recibida.'],
    ['http-referrer', 'Referrer-Policy', !!referrer && ['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin'].includes(referrer), false,
      'Política sin referencia o con restricción de origen.', 'Se evaluó la política efectiva anunciada por la respuesta.'],
    ['http-permissions', 'Permissions-Policy', restrictedPermissions.length === 3, false,
      'Restringe cámara, micrófono y geolocalización para la superficie pública observada.', 'Se comprobaron las tres directivas.'],
    ['http-hsts', 'Strict-Transport-Security', Number.isSafeInteger(maxAge) && maxAge > 0, false,
      'En HTTPS, anuncia max-age mayor que cero.', 'Se verificó la política de transporte publicada.'],
  ] as const
  const evidenceValues: Record<typeof entries[number][0], string | number> = {
    'http-csp': !csp ? 'Ausente' : broadScript ? 'Fuentes de script amplias o inline/eval habilitado' : 'Presente; sin fuentes de script amplias detectadas',
    'http-frames': sources ? (cspProtectsFrames ? 'frame-ancestors restrictivo' : 'frame-ancestors permisivo o inválido')
      : xFrame === 'DENY' || xFrame === 'SAMEORIGIN' ? xFrame : 'Sin restricción acreditada',
    'http-nosniff': headers.get('x-content-type-options')?.trim().toLowerCase() === 'nosniff' ? 'nosniff' : 'Ausente u otro valor',
    'http-referrer': referrer && ['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin', 'origin',
      'origin-when-cross-origin', 'no-referrer-when-downgrade', 'unsafe-url'].includes(referrer) ? referrer : 'Ausente u otro valor',
    'http-permissions': restrictedPermissions.join(', ') || 'Sin directivas restrictivas acreditadas',
    'http-hsts': Number.isSafeInteger(maxAge) ? `max-age=${maxAge}` : 'Valor fuera de rango',
  }
  return entries.map(([id, title, meets, partial, criterion, evidence]): ObservationDraft => ({
    id, title, source: 'http',
    status: id === 'http-hsts' && new URL(url).protocol !== 'https:'
      ? 'no-aplicable'
      : meets ? 'conforme' : partial ? 'parcial' : 'no-conforme',
    criterion, evidence, coverage: `Portada autorizada, HTTP ${responseStatus}.`, reference: url,
    metrics: [{ label: 'Valor evaluado', value: evidenceValues[id] }],
  }))
}

export async function observeHeaders(options: SourceOptions, configured: string | undefined, request = fetch): Promise<ObservationDraft[]> {
  const url = parseAllowedUrl(configured ?? (options.environment === 'produccion' ? deploymentOrigin : undefined), options.environment)
  const reference = url?.href
  const pending: ObservationDraft = {
    id: 'http-headers', title: 'Cabeceras HTTP del despliegue', source: 'http', status: 'pendiente',
    criterion: 'Consulta puntual de la portada del origen autorizado.',
    evidence: 'El origen autorizado no está configurado o no devolvió una respuesta utilizable.',
    reference,
  }
  if (!url || url.pathname !== '/' || (options.environment === 'produccion' && url.origin !== deploymentOrigin)) return [pending]
  try {
    const response = await request(url, {
      redirect: 'error', cache: 'no-store',
      signal: AbortSignal.any([options.signal, AbortSignal.timeout(5000)]),
    })
    await response.body?.cancel()
    return response.ok ? headerControls(response.headers, url.href, response.status) : [pending]
  } catch {
    return [pending]
  }
}
