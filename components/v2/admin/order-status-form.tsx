'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { statusLabel } from '@/components/v2/order-status-badge'
import { Button } from '@/components/v2/ui/button'

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'in_transit', 'delivered', 'cancelled']

export function OrderStatusForm({ orderId, currentStatus }: { orderId: string; currentStatus: string }) {
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ status }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'No se pudo actualizar el estado.')

      setMessage('Estado actualizado correctamente.')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--brand)]/30 bg-white p-5">
      <h2 className="font-display mb-4 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">Cambiar estado</h2>

      {error && (
        <p className="mb-3 rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
          {error}
        </p>
      )}
      {message && (
        <p className="mb-3 rounded-[var(--radius-v2)] bg-[var(--status-delivered)]/10 p-3 text-sm font-bold text-[var(--status-delivered)]">
          {message}
        </p>
      )}

      <select
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
      >
        {ORDER_STATUSES.map((value) => (
          <option key={value} value={value}>
            {statusLabel(value)}
          </option>
        ))}
      </select>

      <Button onClick={handleSave} disabled={saving || status === currentStatus} className="mt-3 w-full">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Guardando…' : 'Actualizar estado'}
      </Button>
    </div>
  )
}
