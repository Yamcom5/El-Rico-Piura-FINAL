import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { verifyDatabase } from './postgres.mjs'

verifyDatabase()

const children = []
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:15432',
  SUPABASE_URL: 'http://127.0.0.1:15432',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-audit-build',
  SUPABASE_PUBLISHABLE_KEY: 'local-audit-build',
  SUPABASE_SERVICE_ROLE_KEY: '',
  ORDER_EMAILS_ENABLED: 'false',
  RESEND_API_KEY: '',
  CULQI_SECRET_KEY: '',
  MOCK_SUPABASE_PORT: '15433',
  SMOKE_BASE_URL: 'http://127.0.0.1:15431',
  AUDIT_APP_ORIGIN: 'http://127.0.0.1:15431',
  AUDIT_STORAGE_URL: 'http://127.0.0.1:15432',
  AUDIT_STORAGE_SERVICE_ROLE_KEY: 'local-audit-test-storage',
  AUDIT_ALLOWED_USER_IDS: '12345678-1234-4234-8234-123456789abc',
  AUDIT_EXECUTION_ENV: 'local',
  AUDIT_LOCAL_TARGET: 'http://127.0.0.1:15432',
  AUDIT_SECURITY_HTTP_ORIGIN: 'http://127.0.0.1:15431',
  AUDIT_OBSERVED_QUERY_URL: 'http://127.0.0.1:15432/__audit/query',
  AUDIT_OBSERVED_QUERY_TOKEN: randomBytes(32).toString('base64url'),
  AUDIT_OBSERVED_ENVIRONMENT: 'aislado',
  AUDIT_OBSERVED_VISIBILITY: 'complete',
}

function start(args, stdio = 'inherit') {
  const child = spawn(process.execPath, args, { env, stdio, windowsHide: true })
  const exited = new Promise((resolve) => {
    child.once('exit', (code) => resolve(code ?? 1))
    child.once('error', () => resolve(1))
  })
  children.push(child)
  return { child, exited }
}

async function run(args) {
  const code = await start(args).exited
  if (code !== 0) process.exitCode = 1
  return code
}

async function waitFor(url, processHandle) {
  for (let attempt = 0; attempt < 25; attempt++) {
    if (processHandle.child.exitCode !== null) break
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(1000) })
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`El servicio local de pruebas no respondió: ${url}`)
}

try {
  for (const port of [15431, 15432, 15433]) {
    await new Promise((resolve, reject) => {
      const probe = createServer().once('error', reject)
      probe.listen(port, '127.0.0.1', () => probe.close(resolve))
    })
  }
  if ((await run(['tests/audit/postgres.mjs', '--verify', '--phase2'])) !== 0) throw new Error('Falló la verificación inicial de PostgreSQL.')
  const catalog = start(['tests/smoke/mock-supabase-server.mjs'], 'ignore')
  await waitFor('http://127.0.0.1:15433/__mock/health', catalog)
  const fixture = start(['tests/audit/local-fixture.mjs'])
  await waitFor('http://127.0.0.1:15432/', fixture)
  const app = start(['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '15431'])
  await waitFor('http://127.0.0.1:15431/api/health', app)
  await run(['node_modules/@playwright/test/cli.js', 'test', '--config', 'tests/audit/playwright.config.ts'])
  await run(['node_modules/@playwright/test/cli.js', 'test', 'tests/smoke'])
} finally {
  for (const child of children) if (child.exitCode === null) child.kill()
}
