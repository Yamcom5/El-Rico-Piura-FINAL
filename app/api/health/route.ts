import { createRequestId, logInfo, measureDuration } from '@/lib/observability/logger'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const requestId = createRequestId(request)

  const response = NextResponse.json({
    status: 'ok',
    service: 'el-rico-piura',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV ?? 'development',
  })

  response.headers.set('x-request-id', requestId)

  logInfo('api.health.ok', {
    requestId,
    method: 'GET',
    route: '/api/health',
    status: 200,
    durationMs: measureDuration(startTime),
    message: 'Healthcheck completed successfully',
  })

  return response
}
