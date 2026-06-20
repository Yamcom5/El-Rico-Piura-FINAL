'use client'

declare global {
  interface Window {
    Culqi?: {
      publicKey: string
      settings: (config: Record<string, unknown>) => void
      options?: (config: Record<string, unknown>) => void
      open: () => void
      close?: () => void
      token?: { id: string; object: string } | null
      order?: { id: string } | null
      error?: { user_message?: string; merchant_message?: string; code?: string } | null
    }
    culqi?: () => void
  }
}

let culqiPromise: Promise<void> | null = null

/** Loads the Culqi Checkout v4 script once and shares the result across all callers. */
export function loadCulqi(): Promise<void> {
  if (culqiPromise) return culqiPromise

  if (window.Culqi) {
    culqiPromise = Promise.resolve()
    return culqiPromise
  }

  culqiPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.culqi.com/js/v4'
    script.async = true
    script.onload = () => (window.Culqi ? resolve() : reject(new Error('Culqi no se pudo inicializar.')))
    script.onerror = () => reject(new Error('No se pudo cargar Culqi.'))
    document.head.appendChild(script)
  }).catch((error) => {
    culqiPromise = null
    throw error
  })

  return culqiPromise
}
