import { expect, test, type Page } from '@playwright/test'
import { PRODUCT_IDS } from './fixtures/catalog'

const cartLine = {
  cartKey: `${PRODUCT_IDS.ceviche}:Clasico:cancha`,
  productId: PRODUCT_IDS.ceviche,
  productName: 'Ceviche Clasico',
  imageUrl: null,
  flavor: 'Clasico',
  unitPrice: 31.5,
  quantity: 2,
  optionsLabel: 'Sabor: Clasico | Extras: Cancha extra',
  extras: [
    {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      name: 'Cancha extra',
      price: 3,
      quantity: 1,
    },
  ],
}

async function blockExternalRequests(page: Page) {
  const blocked: string[] = []

  await page.route(/^https?:\/\//, async (route) => {
    const requestUrl = new URL(route.request().url())
    const allowedHosts = new Set(['127.0.0.1', 'localhost', 'host.docker.internal'])

    if (allowedHosts.has(requestUrl.hostname)) {
      await route.continue()
      return
    }

    blocked.push(requestUrl.hostname)
    await route.abort('blockedbyclient')
  })

  return blocked
}

test('ST-01 — Health OK', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.status()).toBe(200)

  const body = await response.json()
  expect(body.status).toBe('ok')
  expect(body.service).toBe('el-rico-piura')
  expect(body.environment).toBe('production')
})

test('ST-02 — Home renderiza', async ({ page }) => {
  const response = await page.goto('/')
  expect(response?.status()).toBeLessThan(500)

  await expect(page.getByRole('heading', { name: /Sabor de Piura/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ver el/i }).first()).toHaveAttribute('href', '/menu')
  await expect(page.getByText(/Algo salio mal|500|Internal Server Error/i)).toHaveCount(0)
})

test('ST-03 — Menu catalogo', async ({ page }) => {
  await page.goto('/menu')

  await expect(page.getByRole('heading', { name: /Nuestro/i })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Ceviches' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Bebidas' })).toBeVisible()
  await expect(page.getByText('Ceviche Clasico')).toBeVisible()
  await expect(page.getByText('Arroz con Mariscos')).toBeVisible()

  await page.getByRole('tab', { name: 'Bebidas' }).click()
  await expect(page.getByText('Chicha Morada')).toBeVisible()

  await page.getByLabel(/Buscar plato/i).fill('Chicha')
  await expect(page.getByText('Chicha Morada')).toBeVisible()
  await expect(page.getByText('Ceviche Clasico')).toHaveCount(0)
})

test('ST-04 — Detalle de producto', async ({ page }) => {
  await page.goto(`/product/${PRODUCT_IDS.ceviche}`)

  await expect(page.getByRole('heading', { name: 'Ceviche Clasico' })).toBeVisible()
  await expect(page.getByText('S/ 28.50').first()).toBeVisible()
  await expect(page.getByRole('button', { name: /Agregar al carrito/i })).toBeVisible()
})

test('ST-05 — Carrito vacio', async ({ page }) => {
  await page.context().clearCookies()
  await page.goto('/cart')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()

  await expect(page.getByRole('heading', { name: /carrito/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ver el/i })).toHaveAttribute('href', '/menu')
})

test('ST-06 — Carrito local', async ({ page }) => {
  await page.addInitScript((line) => {
    window.localStorage.setItem('v2-cart', JSON.stringify([line]))
  }, cartLine)

  await page.goto('/cart')

  await expect(page.getByText('Ceviche Clasico')).toBeVisible()
  await expect(page.getByText(/Sabor: Clasico/)).toBeVisible()
  await expect(page.getByText('S/ 63.00').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /Continuar al pago/i })).toHaveAttribute('href', '/checkout')
})

test('ST-07 — Redirect shop', async ({ request }) => {
  const response = await request.get('/shop', { maxRedirects: 0 })
  expect(response.status()).toBeGreaterThanOrEqual(300)
  expect(response.status()).toBeLessThan(400)

  const location = response.headers().location ?? ''
  expect(location).toContain('/menu')
})

test('ST-08 — Login UI', async ({ page }) => {
  await page.goto('/login')

  await expect(page.getByLabel(/Correo/i)).toBeVisible()
  await expect(page.getByLabel(/Contrase/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Iniciar/i })).toBeVisible()
  await expect(page.locator('a[href="/sign-up"]')).toHaveAttribute('href', '/sign-up')
  await expect(page.getByRole('link', { name: /Olvidaste/i })).toHaveAttribute('href', '/forgot-password')
})

test('ST-09 — Registro valida contrasena', async ({ page }) => {
  await page.route('**/auth/v1/signup', () => {
    throw new Error('Smoke test must not call Supabase sign-up')
  })

  await page.goto('/sign-up')
  await page.getByLabel('Nombre').fill('Smoke')
  await page.getByLabel('Apellido').fill('Tester')
  await page.getByLabel(/Correo/i).fill('smoke@example.test')
  await page.getByLabel(/Contrase/i).fill('password123')
  await page.getByLabel(/Confirmar/i).fill('password456')
  await page.getByRole('button', { name: /Crear cuenta/i }).click()

  await expect(page.getByText(/no coinciden/i)).toBeVisible()
})

test('ST-10 — Recuperacion UI', async ({ page }) => {
  await blockExternalRequests(page)
  await page.goto('/forgot-password')

  await expect(page.getByLabel(/Correo/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Enviar enlace/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /Volver al login/i })).toHaveAttribute('href', '/login')
})

test('ST-11 — OpenAPI general', async ({ request }) => {
  const response = await request.get('/api-docs/openapi.json')
  expect(response.status()).toBe(200)

  const body = await response.json()
  expect(body.openapi).toBeTruthy()
  expect(body.paths).toBeTruthy()
  expect(body.paths['/api/checkout']).toBeTruthy()
  expect(body.paths['/api/admin/products']).toBeTruthy()
  expect(body.paths['/api/admin/orders/{id}']).toBeTruthy()
})

test('ST-12 — Checkout sin sesion', async ({ page }) => {
  await page.context().clearCookies()
  await page.addInitScript(() => window.localStorage.clear())

  await page.goto('/checkout')
  await expect(page).toHaveURL(/\/login\?redirectTo=\/checkout$/)
  await expect(page.getByRole('heading', { name: /Finalizar compra/i })).toHaveCount(0)
})

test('ST-13 — Admin API bloquea', async ({ request }) => {
  const response = await request.get('/api/admin/products')
  expect(response.status()).toBe(401)

  const body = await response.json()
  expect(body.error).toBeTruthy()
  expect(response.status()).not.toBe(200)
})



