import { expect, test, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const origin = 'http://127.0.0.1:15431'
const endpoint = '/api/admin/audit/checks/public-http/runs'
const phase2 = [
  { slug: 'access', check: 'access-controls', button: 'Ejecutar auditoría', evidence: 'Perfiles' },
  { slug: 'security', check: 'security-controls', button: 'Actualizar auditoría', evidence: 'RLS' },
  { slug: 'database', check: 'database-controls', button: 'Analizar base de datos', evidence: 'Inventario' },
]

test.beforeAll(async ({ request }) => {
  const fixture = await request.get('http://127.0.0.1:15432/')
  expect(await fixture.json()).toEqual({ fixture: 'elrico-audit-phase1' })
  expect((await request.get('/api/health')).ok()).toBeTruthy()
})

async function login(request: APIRequestContext, account: 'auditor' | 'otro') {
  const response = await request.post('/auth/sign-in', {
    data: { email: `${account}@example.invalid`, password: 'local-test-only' },
  })
  expect(response.ok()).toBeTruthy()
}

test('protege páginas y API incluso si el usuario tiene rol administrador', async ({ page }) => {
  const anonymous = await page.request.post(endpoint, { headers: { origin } })
  expect(anonymous.status()).toBe(401)
  await page.goto('/admin/audit')
  await expect(page).toHaveURL(/\/login/)
  await login(page.request, 'otro')
  const pageResponse = await page.goto('/admin/audit/availability')
  expect(pageResponse?.status()).toBe(404)
  await expect(page.getByText('Hallazgos históricos')).toHaveCount(0)
  expect((await page.request.post(endpoint, { headers: { origin } })).status()).toBe(403)
  for (const audit of phase2) {
    expect((await page.request.post(`/api/admin/audit/checks/${audit.check}/runs`, { headers: { origin } })).status()).toBe(403)
  }
})

test('navega las diez auditorías y conserva los ocho hallazgos históricos', async ({ page }) => {
  await login(page.request, 'auditor')
  await page.goto('/admin/audit')
  await expect(page.getByRole('heading', { name: 'Centro de Auditoría', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Auditoría', exact: true })).toBeVisible()
  await expect(page.locator('summary').filter({ hasText: /F0-0[1-8]/ })).toHaveCount(8)
  const links = await page.locator('a[href^="/admin/audit/"]').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')!))
  expect(links).toHaveLength(10)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Abrir menú' }).click()
  await expect(page.getByRole('link', { name: 'Auditoría', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Auditoría', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Centro de Auditoría', exact: true })).toBeVisible()
  for (const link of links) {
    const response = await page.goto(link)
    expect(response?.ok()).toBeTruthy()
    await expect(page.getByRole('heading', { name: 'Comprobaciones' })).toBeVisible()
    if (!link.endsWith('/availability') && !phase2.some(({ slug }) => link.endsWith(`/${slug}`))) {
      const checks = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Comprobaciones' }) })
      await expect(checks.getByText('No implementado', { exact: true })).toBeVisible()
    }
  }
})

for (const audit of phase2) {
  test(`Fase 2 · ${audit.slug} ejecuta y conserva evidencia aislada`, async ({ page }) => {
    await login(page.request, 'auditor')
    await page.goto(`/admin/audit/${audit.slug}`)
    const pending = page.waitForResponse((response) =>
      response.request().method() === 'POST' && response.url().endsWith(`/checks/${audit.check}/runs`))
    await page.getByRole('button', { name: audit.button, exact: true }).click()
    const response = await pending
    expect(response.ok()).toBeTruthy()
    const { id } = await response.json()
    const saved = page.locator(`#ejecucion-${id}`)
    await expect(saved).toContainText(audit.evidence)
    await expect(saved).toContainText(/Aislado|Sintético/)
    await page.reload()
    await expect(saved).toContainText(audit.evidence)
  })
}

test('ejecuta, guarda y vuelve a leer dos observaciones HTTP aisladas', async ({ page }) => {
  await login(page.request, 'auditor')
  const rejection = await page.request.post(endpoint, {
    headers: { origin: 'http://127.0.0.1:15999', 'x-audit-request-id': randomUUID() },
  })
  expect(rejection.status()).toBe(403)
  await page.goto('/admin/audit/availability?environment=produccion')
  await page.getByRole('button', { name: 'Comprobar disponibilidad' }).click()
  await expect(page.getByRole('cell', { name: /HTTP 200/ })).toBeVisible()
  await expect(page.getByRole('cell', { name: /HTTP 404/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Endpoint de salud/ })).toContainText('No conforme')
  await page.reload()
  await expect(page.getByRole('row', { name: /Aplicación ElRicoPiura/ })).toContainText('Conforme')
  await expect(page.getByRole('cell', { name: /HTTP 404/ })).toBeVisible()
})

test('un fallo de almacenamiento no se anuncia como ejecución guardada', async ({ request }) => {
  await login(request, 'auditor')
  const response = await request.post(endpoint, {
    headers: { origin, 'x-audit-request-id': 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
  })
  expect(response.status()).toBe(503)
  expect(await response.json()).toEqual({ error: 'No se pudo confirmar el guardado de la ejecución.' })
})
