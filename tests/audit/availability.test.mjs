import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkAvailability, productionTarget } from '../../lib/audit/availability.ts'
import { isAuditMember } from '../../lib/audit/membership.ts'

describe('control de acceso de Auditoría', () => {
  const auditor = '12345678-1234-4234-8234-123456789abc'

  it('exige una identidad explícita y cierra el acceso si la lista es inválida', () => {
    assert.equal(isAuditMember(auditor, auditor), true)
    assert.equal(isAuditMember(auditor, undefined), false)
    assert.equal(isAuditMember(auditor, `${auditor},administrador`), false)
    assert.equal(isAuditMember('87654321-4321-4321-8321-cba987654321', auditor), false)
  })
})

describe('comprobación de disponibilidad', () => {
  it('mantiene separados la portada y el contrato del endpoint de salud', async () => {
    const observations = await checkAvailability(productionTarget, async (url, init) => {
      assert.equal(init?.redirect, 'manual')
      return new URL(String(url)).pathname === '/'
        ? new Response('portada', { status: 200 })
        : new Response('no existe', { status: 404 })
    })
    assert.deepEqual(observations.map(({ status, httpStatus }) => [status, httpStatus]), [
      ['conforme', 200], ['no-conforme', 404],
    ])
    assert.ok(observations.every((item) => item.observedEnvironment === 'produccion' && item.durationMs >= 0))
  })

  it('registra timeout y error de conexión sin atribuir indisponibilidad global', async () => {
    const observations = await checkAvailability(productionTarget, async (url) => {
      if (new URL(String(url)).pathname === '/') throw new DOMException('test', 'TimeoutError')
      throw new Error('mensaje de red privado')
    })
    assert.deepEqual(observations.map(({ outcome, status, httpStatus }) => [outcome, status, httpStatus]), [
      ['timeout', 'pendiente', null], ['connection-error', 'pendiente', null],
    ])
    assert.ok(!JSON.stringify(observations).includes('mensaje de red privado'))
  })

  it('acepta salud JSON válida y limita el contenido de la evidencia', async () => {
    const results = await checkAvailability(productionTarget, async () =>
      Response.json({ status: 'ok', raw: 'dato no permitido' }))
    assert.ok(results.every((item) => item.status === 'conforme'))
    assert.ok(!JSON.stringify(results).includes('dato no permitido'))
  })

  it('rechaza HTML y respuestas de redirección como prueba de salud', async () => {
    const results = await checkAvailability(productionTarget, async (url) =>
      new URL(String(url)).pathname === '/'
        ? new Response(null, { status: 302, headers: { location: 'https://example.org/' } })
        : new Response('<html>ok</html>'))
    assert.ok(results.every((item) => item.status === 'no-conforme'))
  })
})
