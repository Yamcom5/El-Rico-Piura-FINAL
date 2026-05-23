import { NextResponse } from 'next/server'
import { buildOpenApiSpec } from '../../openapi'

export async function GET() {
  return NextResponse.json(buildOpenApiSpec('security'))
}
