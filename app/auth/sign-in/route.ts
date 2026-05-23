import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'
import { isValidEmail, sanitizeEmail } from '@/lib/security'
import { requireSupabaseConfig } from '@/lib/supabase/config'

const MAX_FAILED_ATTEMPTS = 3
const LOCK_WINDOW_MS = 60 * 1000
const attempts = new Map<string, { count: number; lockedUntil: number }>()

function getAttemptKey(request: NextRequest, email: string) {
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const realIp = request.headers.get('x-real-ip')?.trim()
  return `${email}:${forwardedFor || realIp || 'unknown'}`
}

function getRetrySeconds(lockedUntil: number) {
  return Math.max(1, Math.ceil((lockedUntil - Date.now()) / 1000))
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const email = sanitizeEmail(body?.email)
  const password = typeof body?.password === 'string' ? body.password : ''
  const captchaToken = typeof body?.captchaToken === 'string' ? body.captchaToken : undefined

  if (!isValidEmail(email) || !password || password.length > 128) {
    return NextResponse.json(
      { error: 'Correo y contraseña son requeridos.' },
      { status: 400 },
    )
  }

  const attemptKey = getAttemptKey(request, email)
  const currentAttempt = attempts.get(attemptKey)

  if (currentAttempt?.lockedUntil && currentAttempt.lockedUntil > Date.now()) {
    const retryAfter = getRetrySeconds(currentAttempt.lockedUntil)
    return NextResponse.json(
      {
        error: `Demasiados intentos fallidos. Intenta nuevamente en ${retryAfter} segundos.`,
        retryAfter,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
        },
      },
    )
  }

  const { url, publishableKey } = requireSupabaseConfig()
  const cookiesToSet: Array<{
    name: string
    value: string
    options?: Parameters<NextResponse['cookies']['set']>[2]
  }> = []

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value))
        cookiesToSet.push(...items)
      },
    },
  })

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: captchaToken ? { captchaToken } : undefined,
  })

  if (error) {
    const nextCount = (currentAttempt?.count || 0) + 1
    const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCK_WINDOW_MS : 0

    attempts.set(attemptKey, {
      count: nextCount >= MAX_FAILED_ATTEMPTS ? 0 : nextCount,
      lockedUntil,
    })

    if (lockedUntil) {
      const retryAfter = getRetrySeconds(lockedUntil)
      return NextResponse.json(
        {
          error: `Demasiados intentos fallidos. Intenta nuevamente en ${retryAfter} segundos.`,
          retryAfter,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfter),
          },
        },
      )
    }

    return NextResponse.json(
      { error: `Credenciales invalidas. Intento ${nextCount} de ${MAX_FAILED_ATTEMPTS}.` },
      { status: 401 },
    )
  }

  attempts.delete(attemptKey)

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError) {
    return NextResponse.json(
      { error: 'No se pudo verificar el perfil del usuario.' },
      { status: 500 },
    )
  }

  const isAdmin = profile?.role === 'administrador'

  const response = NextResponse.json({
    redirectTo: isAdmin ? '/admin' : '/shop',
  })

  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options)
  })

  return response
}
