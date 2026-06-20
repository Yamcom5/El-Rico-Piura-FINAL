import { requireCulqiSecretKey } from '@/lib/payments/culqi-config'

const CULQI_API_BASE = 'https://api.culqi.com/v2'

export type CulqiChargeResult = {
  ok: boolean
  chargeId: string | null
  message: string | null
  raw: unknown
}

async function culqiRequest(path: string, init: RequestInit): Promise<CulqiChargeResult> {
  const secretKey = requireCulqiSecretKey()
  const response = await fetch(`${CULQI_API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secretKey}`,
      ...init.headers,
    },
  })

  const body = await response.json().catch(() => null)

  return {
    ok: response.ok,
    chargeId: typeof body?.id === 'string' ? body.id : null,
    message: body?.user_message ?? body?.merchant_message ?? body?.message ?? null,
    raw: body,
  }
}

/** amount in centavos (e.g. S/ 25.50 -> 2550), currencyCode 'PEN'. */
export function createCulqiCharge(params: {
  amount: number
  currencyCode: string
  email: string
  sourceId: string
  description: string
}) {
  return culqiRequest('/charges', {
    method: 'POST',
    body: JSON.stringify({
      amount: params.amount,
      currency_code: params.currencyCode,
      email: params.email,
      source_id: params.sourceId,
      description: params.description,
      capture: true,
    }),
  })
}

export function getCulqiCharge(chargeId: string) {
  return culqiRequest(`/charges/${encodeURIComponent(chargeId)}`, { method: 'GET' })
}
