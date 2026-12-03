'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Activity } from 'lucide-react'
import { Button } from '@/components/v2/ui/button'
import { availabilityCheck } from '@/lib/audit/registry'

export function RunAuditCheck({ enabled, check = availabilityCheck, allowFull = false }: {
  enabled: boolean
  check?: { id: string; auditId: string; title: string }
  allowFull?: boolean
}) {
  const router = useRouter()
  const [running, setRunning] = useState(false)
  const [scope, setScope] = useState('window')
  const [feedback, setFeedback] = useState<{ text: string; failed: boolean }>()

  async function run() {
    setRunning(true)
    setFeedback(undefined)
    try {
      const response = await fetch(`/api/admin/audit/checks/${check.id}/runs`, {
        method: 'POST',
        headers: { 'x-audit-request-id': crypto.randomUUID(), 'x-audit-scope': scope },
      })
      if (!response.ok) {
        const { error } = await response.json()
        setFeedback({ text: error, failed: true })
        return
      }
      const { id } = await response.json()
      setFeedback({ text: 'Ejecución guardada en el historial.', failed: false })
      router.replace(`/admin/audit/${check.auditId}?run=${encodeURIComponent(id)}#ejecucion-${encodeURIComponent(id)}`)
      router.refresh()
    } catch {
      setFeedback({ text: 'No se pudo confirmar la ejecución.', failed: true })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-2">
      {allowFull && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          Alcance del análisis
          <select value={scope} onChange={({ target }) => setScope(target.value)} disabled={running}
            className="rounded-md border border-[var(--border-c)] bg-white px-2 py-1">
            <option value="window">Últimos 30 días UTC</option>
            <option value="full">Tablas completas</option>
          </select>
        </label>
      )}
      <Button type="button" disabled={!enabled || running} onClick={run}>
        <Activity className="h-4 w-4" />
        {running ? 'Comprobando…' : check.title}
      </Button>
      {feedback && <p role={feedback.failed ? 'alert' : 'status'} className="text-sm text-[var(--muted)]">{feedback.text}</p>}
    </div>
  )
}
