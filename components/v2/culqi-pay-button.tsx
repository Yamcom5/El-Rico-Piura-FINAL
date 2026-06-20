'use client'

import { useState } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { loadCulqi } from '@/lib/v2/culqi-loader'
import { Button } from '@/components/v2/ui/button'

type CulqiPayButtonProps = {
  orderId: string
  amount: number
  email: string
  description: string
  onSuccess: () => void
  onError: (message: string) => void
}

/**
 * Opens Culqi Checkout v4's hosted card form and charges the given order once a token comes back.
 * NOTE: built from the publicly documented Culqi.js v4 shape (Culqi.publicKey/settings/open,
 * window.culqi callback reading Culqi.token/Culqi.error) — Culqi's docs site is a JS SPA I couldn't
 * fetch statically to triple-check field names. Verify this against the exact snippet your
 * CulqiPanel (Desarrollo > Llaves de prueba > Checkout) generates before going live.
 */
export function CulqiPayButton({ orderId, amount, email, description, onSuccess, onError }: CulqiPayButtonProps) {
  const [loading, setLoading] = useState(false)

  const chargeWithToken = async (sourceId: string) => {
    try {
      const response = await fetch('/api/payments/culqi/charge', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, sourceId, email }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        onError(result.error ?? 'El pago fue rechazado.')
        return
      }
      onSuccess()
    } catch {
      onError('No se pudo confirmar el pago. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleClick = async () => {
    setLoading(true)
    try {
      await loadCulqi()
    } catch {
      setLoading(false)
      onError('No se pudo cargar la pasarela de pago.')
      return
    }

    const publicKey = process.env.NEXT_PUBLIC_CULQI_PUBLIC_KEY
    if (!publicKey || !window.Culqi) {
      setLoading(false)
      onError('Pago con tarjeta no disponible en este momento.')
      return
    }

    window.Culqi.publicKey = publicKey
    window.Culqi.settings({
      title: description,
      currency: 'PEN',
      amount: Math.round(amount * 100),
    })

    window.culqi = () => {
      if (window.Culqi?.token?.id) {
        void chargeWithToken(window.Culqi.token.id)
        return
      }
      setLoading(false)
      onError(window.Culqi?.error?.user_message ?? window.Culqi?.error?.merchant_message ?? 'Pago cancelado.')
    }

    window.Culqi.open()
  }

  return (
    <Button type="button" size="lg" className="w-full" onClick={handleClick} disabled={loading}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
      {loading ? 'Procesando pago…' : 'Pagar con tarjeta (Culqi)'}
    </Button>
  )
}
