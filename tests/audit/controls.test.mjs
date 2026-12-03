import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { describe, it } from 'node:test'
import { authenticationControls, headerControls, loadAuthPolicy, loadIsolatedAccessTests, loadSecurityAdvisor } from '../../lib/audit/phase2/management.ts'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === './management' && context.parentURL?.endsWith('/access-security.ts')) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  },
})
const { collectAccess, collectSecurity, controlStatements } = await import('../../lib/audit/phase2/access-security.ts')

const isolated = { environment: 'aislado', signal: new AbortController().signal }

describe('controles de autenticación y seguridad', () => {
  it('distingue el criterio de 8 caracteres de los controles sin evidencia', () => {
    const results = authenticationControls({ minimumLength: 7, leakedPasswordProtection: false, mfaTotp: true })
    assert.equal(results.find(({ id }) => id === 'password-length').status, 'no-conforme')
    assert.equal(results.find(({ id }) => id === 'leaked-passwords').status, 'no-conforme')
    assert.equal(results.find(({ id }) => id === 'auth-captcha').status, 'pendiente')
    assert.equal(results.find(({ id }) => id === 'auth-mfa').status, 'pendiente')
    assert.match(results.find(({ id }) => id === 'password-length').criterion, /8 caracteres/)
  })

  it('rechaza una respuesta de Auth con campos distintos de la proyección autorizada', async () => {
    const result = await loadAuthPolicy(isolated, 'http://127.0.0.1:15432/policy', undefined, async () =>
      Response.json({ minimumLength: 8, captcha_secret: 'dato no permitido' }))
    assert.equal(result, undefined)
  })

  it('no consulta Advisor ni un origen HTTP externo en aislamiento', async () => {
    const blocked = async () => { throw new Error('No se debe invocar la red') }
    assert.equal(await loadSecurityAdvisor(isolated, 'aaaaaaaaaaaaaaaaaaaa', 'fixture', blocked), undefined)
    assert.equal(await loadAuthPolicy(isolated, 'https://example.org/policy', undefined, blocked), undefined)
  })

  it('distingue las cabeceras conformes de una CSP parcial', () => {
    const results = headerControls(new Headers({
      'content-security-policy': "default-src 'self'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'",
      'x-content-type-options': 'nosniff',
      'strict-transport-security': 'max-age=31536000',
    }), 'https://example.invalid/')
    assert.equal(results.find(({ id }) => id === 'http-csp').status, 'parcial')
    assert.equal(results.find(({ id }) => id === 'http-frames').status, 'conforme')
    assert.equal(results.find(({ id }) => id === 'http-nosniff').status, 'conforme')
    assert.equal(results.find(({ id }) => id === 'http-hsts').status, 'conforme')
    assert.equal(results.find(({ id }) => id === 'http-referrer').status, 'no-conforme')
  })

  it('deja pendiente la cobertura del catálogo al recibir permisos insuficientes', async () => {
    const reject = async () => { throw new Error('permiso insuficiente') }
    const results = await collectAccess(reject, { ...isolated, visibility: 'visible' })
    assert.equal(results.find(({ id }) => id === 'access-profiles').status, 'pendiente')
    assert.equal(results.find(({ id }) => id === 'access-grants').status, 'pendiente')
  })

  it('trata el grant con un predicado de perfil propio acreditado como hallazgo confirmado', async () => {
    const run = async (query) => query === controlStatements[0]
      ? [{ profile_role: 'cliente', account_state: 'Activo', profile_count: 2 }]
      : [{
        object_name: 'profiles', column_name: 'role', grant_name: 'UPDATE', principal: 'authenticated',
        expected: false, effective: true, rls: true, has_triggers: false, has_restrictive_policy: false,
        exact_self_policy: true, policies: ['profiles_update'],
      }]
    const result = await collectAccess(run, { ...isolated, visibility: 'complete' })
    const finding = result.find(({ id }) => id.startsWith('grant-profiles'))
    assert.equal(finding.status, 'no-conforme')
    assert.equal(finding.classification, 'confirmado')
    assert.equal(finding.priority, 'Crítica')
  })

  it('registra las pruebas guardadas sin confundir los controles del Centro con Supabase Auth', async () => {
    const result = await loadIsolatedAccessTests(isolated, 'http://127.0.0.1:15432/tests', undefined, async () =>
      Response.json({ observedAt: '2026-12-03T03:30:00Z', allowedAuditor: true, deniedOutsideList: true, deniedAnonymous: true }))
    assert.equal(result.status, 'parcial')
    assert.match(result.evidence, /propietarios queda pendiente/)
    assert.match(result.coverage, /No acredita políticas/)
  })

  it('distingue tablas internas de una tabla sin RLS con un grant activo', async () => {
    const run = async (query) => query === controlStatements[2]
      ? [{ table_name: 'order_email_events', rls: true, policy_count: 0, client_grant: false },
        { table_name: 'products', rls: false, policy_count: 0, client_grant: true }]
      : []
    const result = await collectSecurity(run, { ...isolated, visibility: 'complete' })
    assert.equal(result.find(({ id }) => id === 'rls-enabled').classification, 'confirmado')
    assert.equal(result.find(({ id }) => id === 'rls-empty').status, 'conforme')
  })
})
