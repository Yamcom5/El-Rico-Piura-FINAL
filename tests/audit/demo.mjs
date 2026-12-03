import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { demoOwnerPassword, ownerId } from './demo-owner.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const evidence = fileURLToPath(new URL('../../test-results/audit-demo/access-evidence.json', import.meta.url))
const localOrigin = 'http://127.0.0.1:15431'
const fixtureOrigin = 'http://127.0.0.1:15432'
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !/^(AUDIT_|NEXT_|SUPABASE_|VERCEL_|CULQI_|RESEND_|ORDER_EMAILS_|GOOGLE_|TURNSTILE_|CLOUDFLARE_|DATABASE_URL$|NODE_ENV$)|(?:TOKEN|SECRET|PASSWORD|API_KEY)/i.test(key)))
Object.assign(env, {
  NODE_ENV: 'production',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: fixtureOrigin,
  SUPABASE_URL: fixtureOrigin,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-audit-build',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: '',
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: '',
  NEXT_PUBLIC_CULQI_PUBLIC_KEY: '',
  ORDER_EMAILS_ENABLED: 'false',
  MOCK_SUPABASE_PORT: '15433',
  AUDIT_APP_ORIGIN: localOrigin,
  AUDIT_STORAGE_URL: fixtureOrigin,
  AUDIT_STORAGE_SERVICE_ROLE_KEY: randomBytes(32).toString('base64url'),
  AUDIT_ALLOWED_USER_IDS: `12345678-1234-4234-8234-123456789abc,${ownerId}`,
  AUDIT_EXECUTION_ENV: 'local',
  AUDIT_LOCAL_TARGET: fixtureOrigin,
  AUDIT_SECURITY_HTTP_ORIGIN: localOrigin,
  AUDIT_DEMO_OWNER: '1',
  AUDIT_DEMO_ACCESS_EVIDENCE_FILE: evidence,
  AUDIT_OBSERVED_QUERY_URL: `${fixtureOrigin}/__audit/query`,
  AUDIT_OBSERVED_QUERY_TOKEN: randomBytes(32).toString('base64url'),
  AUDIT_OBSERVED_ENVIRONMENT: 'aislado',
  AUDIT_OBSERVED_VISIBILITY: 'complete',
  AUDIT_ISOLATED_ACCESS_EVIDENCE_URL: `${fixtureOrigin}/__audit/access-tests`,
  AUDIT_ISOLATED_ACCESS_EVIDENCE_TOKEN: randomBytes(32).toString('base64url'),
})

// Next.js loads project .env files from the original workspace. Mask every key
// that is not part of this explicit local configuration before starting it.
for (const name of ['.env', '.env.production', '.env.production.local', '.env.local']) {
  const file = join(root, name)
  if (!existsSync(file)) continue
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const key = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1]
    if (key && !(key in env)) env[key] = ''
  }
}

for (const port of [15431, 15432, 15433]) {
  await new Promise((resolve, reject) => {
    const socket = createServer().once('error', reject)
    socket.listen(port, '127.0.0.1', () => socket.close(resolve))
  })
}
const storage = spawnSync(process.execPath, ['tests/audit/postgres.mjs', '--verify', '--phase2'], { cwd: root, env, stdio: 'inherit' })
if (storage.status !== 0) throw new Error('El almacén aislado no pasó la verificación.')
demoOwnerPassword(true)

const processes = []
function start(args, cwd = root) {
  const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit', windowsHide: true })
  processes.push(child)
  return child
}
process.on('exit', () => {
  for (const child of processes) if (child.exitCode === null) child.kill()
})
process.on('SIGINT', () => process.exit(0))
process.on('SIGTERM', () => process.exit(0))

async function waitFor(url, child) {
  for (let i = 0; i < 90 && child.exitCode === null; i++) {
    try {
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(3000) })
      if (response.ok) return
    } catch {}
    await new Promise((done) => setTimeout(done, 350))
  }
  throw new Error(`No respondió el servicio local: ${url}`)
}

const catalogScript = pathToFileURL(join(root, 'tests/smoke/mock-supabase-server.mjs')).href
const catalog = start(['--input-type=module', '-e', `
  import { Server } from 'node:http';
  const listen = Server.prototype.listen;
  Server.prototype.listen = function(port, host, ...args) {
    return listen.call(this, port, host === '0.0.0.0' ? '127.0.0.1' : host, ...args);
  };
  await import(${JSON.stringify(catalogScript)});
`])
await waitFor('http://127.0.0.1:15433/__mock/health', catalog)
const fixture = start(['tests/audit/local-fixture.mjs'])
await waitFor(`${fixtureOrigin}/`, fixture)
const app = start([join(root, 'node_modules/next/dist/bin/next'), 'start', '-H', '127.0.0.1', '-p', '15431'])
await waitFor(`${localOrigin}/api/health`, app)
console.log(`Demo de Auditoría disponible en ${localOrigin}/admin/audit`)
