import type { AuditResult, ObservedEnvironment } from './model'

export const productionTarget = {
  origin: 'https://el-rico-piura-final-smkc.vercel.app',
  environment: 'produccion',
} as const

export type AvailabilityTarget = {
  origin: string
  environment: ObservedEnvironment
}

export const availabilitySignals = [
  { id: 'application', path: '/', service: 'Aplicación ElRicoPiura', criterion: 'La portada devuelve HTTP 2xx.' },
  { id: 'health', path: '/api/health', service: 'Endpoint de salud', criterion: 'Devuelve HTTP 2xx y JSON con status igual a ok.' },
] as const

type Outcome = 'passed' | 'http-failed' | 'invalid-response' | 'timeout' | 'connection-error'

export type AvailabilityObservation = AuditResult<'http'> & {
  signal: typeof availabilitySignals[number]['id']
  service: string
  url: string
  scope: 'Sondeo puntual'
  httpStatus: number | null
  durationMs: number
  outcome: Outcome
}

const outcomes = {
  passed: 'Respuesta observada que satisface el criterio.',
  'http-failed': 'La respuesta HTTP observada está fuera del rango 2xx.',
  'invalid-response': 'La respuesta observada no cumple el contrato JSON de salud.',
  timeout: 'El punto de monitoreo alcanzó el tiempo máximo de espera.',
  'connection-error': 'El punto de monitoreo no pudo completar la conexión o la lectura.',
} satisfies Record<Outcome, string>

async function isHealthy(response: Response) {
  const body = response.body
  if (!body) return false
  if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    void body.cancel().catch(() => {})
    return false
  }

  const reader = body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let json = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 4096) {
        void reader.cancel().catch(() => {})
        return false
      }
      json += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }

  try {
    return JSON.parse(json + decoder.decode())?.status === 'ok'
  } catch {
    return false
  }
}

export async function checkAvailability(target: AvailabilityTarget, request: typeof fetch = fetch) {
  return Promise.all(availabilitySignals.map(async (signal): Promise<AvailabilityObservation> => {
    const url = new URL(signal.path, target.origin).href
    const started = performance.now()
    const deadline = AbortSignal.timeout(5000)
    let httpStatus = null
    let outcome: Outcome

    try {
      const response = await request(url, { method: 'GET', redirect: 'manual', cache: 'no-store', signal: deadline })
      httpStatus = response.status
      if (!response.ok || signal.id === 'application') {
        void response.body?.cancel().catch(() => {})
        outcome = response.ok ? 'passed' : 'http-failed'
      } else {
        outcome = await isHealthy(response) ? 'passed' : 'invalid-response'
      }
    } catch (error) {
      outcome = deadline.aborted || (error instanceof Error && error.name === 'TimeoutError')
        ? 'timeout'
        : 'connection-error'
    }

    const status = outcome === 'passed' ? 'conforme'
      : outcome === 'timeout' || outcome === 'connection-error' ? 'pendiente' : 'no-conforme'

    return {
      signal: signal.id, service: signal.service, url, observedAt: new Date().toISOString(),
      observedEnvironment: target.environment, source: 'http', scope: 'Sondeo puntual',
      httpStatus, durationMs: Math.round(performance.now() - started), outcome, status,
      criterion: signal.criterion, evidence: outcomes[outcome],
    }
  }))
}
