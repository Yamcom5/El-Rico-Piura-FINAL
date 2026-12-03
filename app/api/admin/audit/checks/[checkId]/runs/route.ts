import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAuditAccess } from '@/lib/audit/access'
import { checkAvailability } from '@/lib/audit/availability'
import { allowsFullAudit, getAuditConfiguration, getObservedEnvironment } from '@/lib/audit/config'
import { runPhase2Check } from '@/lib/audit/phase2/runner'
import { resolvePhase2Scope } from '@/lib/audit/phase2/scope'
import { availabilityCheck, phase2Checks } from '@/lib/audit/registry'
import { saveAuditRun, savePhase2Run, startPhase2Run } from '@/lib/audit/storage'
import { createRequestId, logWarn } from '@/lib/observability/logger'

export const runtime = 'nodejs'
export const maxDuration = 60

function reply(body: { id: string } | { error: string }, status: number) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request, { params }: { params: Promise<{ checkId: string }> }) {
  const access = await getAuditAccess()
  if (access.kind === 'unauthenticated') return reply({ error: 'Sesión requerida.' }, 401)
  if (access.kind === 'forbidden') return reply({ error: 'Acceso denegado.' }, 403)

  const { checkId } = await params
  const phase2Check = phase2Checks.find((check) => check.id === checkId)
  if (checkId !== availabilityCheck.id && !phase2Check) return reply({ error: 'Comprobación no disponible.' }, 404)

  const config = getAuditConfiguration()
  if (!config) return reply({ error: 'El almacenamiento de auditoría no está configurado.' }, 503)
  if (request.headers.get('origin') !== config.appOrigin) return reply({ error: 'Origen no autorizado.' }, 403)

  const requestId = z.string().uuid().safeParse(request.headers.get('x-audit-request-id'))
  if (!requestId.success) return reply({ error: 'Identificador de ejecución inválido.' }, 400)

  try {
    if (phase2Check) {
      const mode = request.headers.get('x-audit-scope') ?? 'window'
      if (mode !== 'window' && mode !== 'full') return reply({ error: 'Alcance inválido.' }, 400)
      const scope = resolvePhase2Scope(mode, phase2Check.auditId === 'database' && allowsFullAudit())
      if (!scope) return reply({ error: 'El análisis completo no está autorizado para esta fuente.' }, 403)
      if (!await startPhase2Run(config, requestId.data, phase2Check, getObservedEnvironment())) {
        return reply({ error: 'Ya hay una ejecución para esta auditoría y ambiente.' }, 409)
      }
      const observations = await runPhase2Check(phase2Check, scope)
      await savePhase2Run(config, requestId.data, access.userId, phase2Check, observations)
      return reply({ id: requestId.data }, 200)
    }
    const observations = await checkAvailability(config.target)
    await saveAuditRun(config, requestId.data, access.userId, observations)
    return reply({ id: requestId.data }, 200)
  } catch {
    logWarn('audit.run.not_persisted', { requestId: createRequestId(), message: 'La ejecución no pudo confirmarse en el almacén.' })
    return reply({ error: 'No se pudo confirmar el guardado de la ejecución.' }, 503)
  }
}
