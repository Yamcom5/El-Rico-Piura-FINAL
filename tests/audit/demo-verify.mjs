import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { demoOwnerPassword, ownerEmail } from './demo-owner.mjs'

const origin = 'http://127.0.0.1:15431'
const browser = await chromium.launch()
const rejected = []

try {
  const context = await browser.newContext()
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (['http:', 'https:'].includes(url.protocol) && url.hostname !== '127.0.0.1') {
      rejected.push(url.origin)
      await route.abort()
    } else await route.continue()
  })
  const page = await context.newPage()
  const endpoint = '/api/admin/audit/checks/access-controls/runs'
  const headers = { origin, 'x-audit-request-id': randomUUID() }
  const anonymous = await context.request.post(`${origin}${endpoint}`, { headers })
  assert.equal(anonymous.status(), 401)

  const otherContext = await browser.newContext()
  const otherAuth = await otherContext.request.post(`${origin}/auth/sign-in`, {
    data: { email: 'otro@example.invalid', password: 'local-test-only' },
  })
  assert.equal(otherAuth.ok(), true)
  const outside = await otherContext.request.post(`${origin}${endpoint}`, { headers })
  assert.equal(outside.status(), 403)
  await otherContext.close()

  await page.goto(`${origin}/login?redirectTo=/admin/audit`)
  try {
    await page.locator('#login-email').fill(ownerEmail)
    await page.locator('#login-password').fill(demoOwnerPassword())
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()
    await page.waitForURL(`${origin}/admin/audit`, { timeout: 90000 })
  } catch {
    throw new Error('No se pudo iniciar sesión con la cuenta local del propietario.')
  }

  const links = await page.locator('a[href^="/admin/audit/"]').evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('href')))
  assert.equal(links.length, 10)
  for (const link of links) assert.equal((await page.goto(`${origin}${link}`)).ok(), true)
  writeFileSync(new URL('../../test-results/audit-demo/access-evidence.json', import.meta.url), JSON.stringify({
    observedAt: new Date().toISOString(), allowedAuditor: true, deniedOutsideList: true, deniedAnonymous: true,
  }))
  console.log('Cuenta del propietario, diez vistas y denegaciones de acceso verificadas.')

  for (const [slug, check] of [['access', 'access-controls'], ['security', 'security-controls'], ['database', 'database-controls']]) {
    const response = await context.request.post(`${origin}/api/admin/audit/checks/${check}/runs`, {
      headers: { origin, 'x-audit-request-id': randomUUID() }, timeout: 65000,
    })
    assert.equal(response.status(), 200, `No se guardó la auditoría ${slug}`)
    const { id } = await response.json()
    await page.goto(`${origin}/admin/audit/${slug}?run=${id}`)
    await page.locator(`#ejecucion-${id}`).waitFor()
    console.log(`Ejecución e historial del propietario verificados · ${slug}`)
  }
  assert.deepEqual(rejected, [])
  console.log('Navegación verificada exclusivamente en loopback.')
} finally {
  await browser.close()
}
