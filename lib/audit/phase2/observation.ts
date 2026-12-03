import { z } from 'zod'

export const phase2Observation = z.object({
  id: z.string().max(100),
  title: z.string().max(160),
  source: z.enum(['postgres', 'auth', 'advisor', 'http', 'test', 'schema', 'github', 'vercel', 'supabase']),
  status: z.enum(['conforme', 'no-conforme', 'parcial', 'pendiente', 'no-implementado', 'no-aplicable']),
  criterion: z.string().max(1500),
  evidence: z.string().max(3000),
  coverage: z.string().max(1200).optional(),
  priority: z.enum(['Crítica', 'Alta', 'Media', 'Baja']).optional(),
  classification: z.enum(['confirmado', 'advertencia']).optional(),
  reference: z.string().max(300).optional(),
  metrics: z.array(z.object({ label: z.string().max(150), value: z.union([z.string().max(500), z.number().finite()]) })).max(35).optional(),
  observedAt: z.string().datetime({ offset: true }),
  observedEnvironment: z.enum(['produccion', 'aislado']),
  scope: z.string(),
  synthetic: z.boolean(),
})

export type Phase2Observation = z.infer<typeof phase2Observation>

export function safeEvidenceLink(reference?: string) {
  if (!reference) return undefined
  try {
    const link = new URL(reference)
    if (link.protocol !== 'https:' || link.username || link.password || link.search ||
        !['supabase.com', 'github.com', 'vercel.com', 'www.iso.org', 'el-rico-piura-final-smkc.vercel.app'].includes(link.hostname)) return undefined
    return link.href
  } catch {
    return undefined
  }
}
