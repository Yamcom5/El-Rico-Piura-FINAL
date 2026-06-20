'use client'

import { useEffect, useRef, useState } from 'react'

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: {
          sitekey: string
          callback: (token: string) => void
          'expired-callback': () => void
          'error-callback': () => void
        },
      ) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
  }
}

interface AuthCaptchaProps {
  onVerify: (token: string) => void
  onReset: () => void
  resetKey?: number
}

const TURNSTILE_SCRIPT_ID = 'v2-cloudflare-turnstile-script'
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

function loadTurnstileScript() {
  if (typeof window === 'undefined') return
  if (document.getElementById(TURNSTILE_SCRIPT_ID)) return

  const script = document.createElement('script')
  script.id = TURNSTILE_SCRIPT_ID
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  script.async = true
  script.defer = true
  document.head.appendChild(script)
}

export function isCaptchaEnabled() {
  return Boolean(TURNSTILE_SITE_KEY)
}

export function AuthCaptcha({ onVerify, onReset, resetKey = 0 }: AuthCaptchaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return

    loadTurnstileScript()

    const interval = window.setInterval(() => {
      if (window.turnstile) {
        setReady(true)
        window.clearInterval(interval)
      }
    }, 100)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ready || !containerRef.current || widgetIdRef.current) return

    widgetIdRef.current =
      window.turnstile?.render(containerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: onVerify,
        'expired-callback': onReset,
        'error-callback': onReset,
      }) || null

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [onReset, onVerify, ready])

  useEffect(() => {
    if (!widgetIdRef.current || !window.turnstile) return
    window.turnstile.reset(widgetIdRef.current)
    onReset()
  }, [onReset, resetKey])

  if (!TURNSTILE_SITE_KEY) return null

  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-3">
      <div ref={containerRef} className="min-h-[65px]" />
      <p className="mt-2 text-xs text-[var(--muted)]">
        Verificación anti-bots protegida por Cloudflare Turnstile.
      </p>
    </div>
  )
}
