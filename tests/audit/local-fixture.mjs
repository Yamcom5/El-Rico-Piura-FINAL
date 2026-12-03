import http from 'node:http'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { queryDatabase } from './postgres.mjs'
import { demoOwnerPassword, ownerEmail, ownerId } from './demo-owner.mjs'

const auditor = '12345678-1234-4234-8234-123456789abc'
const other = '87654321-4321-4321-8321-cba987654321'
const users = [
  { id: auditor, email: 'auditor@example.invalid', businessRole: 'administrador' },
  { id: other, email: 'otro@example.invalid', businessRole: 'administrador' },
  { id: '00000000-0000-4000-8000-000000000001', email: 'cliente@example.invalid', businessRole: 'cliente' },
]
if (process.env.AUDIT_DEMO_OWNER === '1') {
  users.push({ id: ownerId, email: ownerEmail, businessRole: 'administrador' })
}
const ownerPassword = process.env.AUDIT_DEMO_OWNER === '1' ? demoOwnerPassword() : null
const key = process.env.AUDIT_STORAGE_SERVICE_ROLE_KEY || 'local-audit-test-storage'
const signingKey = randomBytes(32)
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const token = (user) => {
  const payload = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp: 2147483647, role: 'authenticated' })}`
  return `${payload}.${createHmac('sha256', signingKey).update(payload).digest('base64url')}`
}
const identity = (user) => ({ id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} })
function passwordMatches(input, password) {
  if (typeof input !== 'string' || !password) return false
  const candidate = Buffer.from(input)
  const expected = Buffer.from(password)
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}
const json = (response, data, status = 200) => {
  response.writeHead(status, { 'content-type': 'application/json' })
  response.end(JSON.stringify(data))
}

// psql receives base64-encoded JSON, never raw strings from HTTP.
function databaseRequest(operation, payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64')
  const argumentsFor = {
    audit_center_save_run: [
      "(v->>'p_id')::uuid", "(v->>'p_actor')::uuid", "v->>'p_execution_environment'",
      "v->>'p_observed_environment'", "v->>'p_version'", "v->'p_observations'",
    ],
    audit_center_list_runs: [
      "v->>'p_audit'", "v->>'p_status'", "v->>'p_environment'", "v->>'p_source'",
      "(v->>'p_from')::date", "(v->>'p_through')::date", "(v->>'p_offset')::integer",
    ],
    audit_center_save_checks: [
      "(v->>'p_id')::uuid", "(v->>'p_actor')::uuid", "v->>'p_check'", "v->>'p_execution_environment'",
      "v->>'p_observed_environment'", "v->>'p_version'", "v->'p_observations'",
    ],
    audit_center_list_checks: [
      "v->>'p_audit'", "v->>'p_status'", "v->>'p_environment'", "v->>'p_source'", "v->>'p_priority'",
      "(v->>'p_from')::date", "(v->>'p_through')::date", "(v->>'p_offset')::integer",
    ],
    audit_center_start_check: [
      "v->>'p_check'", "v->>'p_environment'", "(v->>'p_id')::uuid",
    ],
    audit_center_latest_results: ["v->>'p_audit'", "v->>'p_environment'"],
  }
  const result = queryDatabase(`
    set role service_role;
    select to_jsonb(public.${operation}(${argumentsFor[operation].join(', ')}))
    from (select convert_from(decode('${data}', 'base64'), 'UTF8')::jsonb v) input;
  `)
  return JSON.parse(result)
}

async function handler(request, response) {
  const url = new URL(request.url, 'http://127.0.0.1:15432')
  const user = users.find((candidate) => request.headers.authorization === `Bearer ${token(candidate)}`)
  if (url.pathname === '/') return json(response, { fixture: 'elrico-audit-phase1' })
  if (url.pathname === '/api/health') return json(response, { status: 'missing' }, 404)
  if (url.pathname === '/__audit/access-tests' && request.method === 'GET') {
    const evidenceFile = process.env.AUDIT_DEMO_ACCESS_EVIDENCE_FILE
    const evidenceToken = process.env.AUDIT_ISOLATED_ACCESS_EVIDENCE_TOKEN
    if (!evidenceFile || !evidenceToken || !passwordMatches(request.headers.authorization, `Bearer ${evidenceToken}`)) {
      return json(response, { message: 'Evidencia de acceso local no autorizada' }, 403)
    }
    return existsSync(evidenceFile)
      ? json(response, JSON.parse(readFileSync(evidenceFile, 'utf8')))
      : json(response, { message: 'La prueba local de acceso aún no se ha ejecutado' }, 404)
  }

  if (request.method === 'POST') {
    let body = ''
    for await (const part of request) {
      body += part
      if (body.length > 64_000) return json(response, { message: 'Fixture payload too large' }, 413)
    }
    const payload = JSON.parse(body)
    if (url.pathname === '/__audit/query') {
      const brokerToken = process.env.AUDIT_OBSERVED_QUERY_TOKEN
      if (!brokerToken || !passwordMatches(request.headers.authorization, `Bearer ${brokerToken}`)) {
        return json(response, { message: 'Fuente local no autorizada' }, 403)
      }
      const { runObservedQuery } = await import('./observed-query.mjs')
      return json(response, { rows: await runObservedQuery(payload.id, payload.params) })
    }
    if (url.pathname === '/auth/v1/token') {
      const login = users.find((candidate) => candidate.email === payload.email &&
        passwordMatches(payload.password, candidate.id === ownerId ? ownerPassword : 'local-test-only'))
      if (!login) return json(response, { message: 'Invalid fixture identity' }, 400)
      return json(response, { access_token: token(login), refresh_token: 'local-fixture-refresh', expires_in: 3600, token_type: 'bearer', user: identity(login) })
    }
    const rpc = url.pathname.split('/').at(-1)
    if (url.pathname.startsWith('/rest/v1/rpc/') && [
      'audit_center_list_runs', 'audit_center_save_run', 'audit_center_save_checks',
      'audit_center_list_checks', 'audit_center_start_check', 'audit_center_latest_results',
    ].includes(rpc)) {
      if (request.headers.apikey !== key) return json(response, { message: 'Fixture service key required' }, 403)
      if (['audit_center_save_run', 'audit_center_save_checks'].includes(rpc) && payload.p_observed_environment !== 'aislado') {
        return json(response, { message: 'Fixture accepts isolated probes only' }, 403)
      }
      if (['audit_center_save_run', 'audit_center_save_checks'].includes(rpc) && payload.p_id === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') {
        return json(response, { message: 'Fixture storage unavailable' }, 503)
      }
      return json(response, databaseRequest(rpc, payload))
    }
    return json(response, { message: 'Unsupported fixture mutation' }, 405)
  }
  if (url.pathname === '/auth/v1/user') {
    return user ? json(response, identity(user)) : json(response, { message: 'No fixture session' }, 401)
  }
  if (url.pathname === '/rest/v1/profiles' && user) return json(response, { role: user.businessRole })

  const catalog = await fetch(`http://127.0.0.1:15433${url.pathname}${url.search}`, {
    headers: request.headers.accept ? { accept: request.headers.accept } : {},
    redirect: 'manual',
  })
  const headers = Object.fromEntries([...catalog.headers].filter(([name]) => ['content-type', 'content-range'].includes(name)))
  response.writeHead(catalog.status, headers)
  response.end(await catalog.text())
}

http.createServer((request, response) => {
  handler(request, response).catch(() => {
    if (!response.headersSent) json(response, { message: 'Local fixture failed' }, 500)
    else response.end()
  })
}).listen(15432, '127.0.0.1')
