# Smoke Tests

## Objetivo

La suite smoke valida trece rutas y comportamientos criticos de El Rico Piura contra la aplicacion ejecutada localmente en Docker. Su objetivo es detectar fallos basicos de disponibilidad, renderizado, navegacion, seguridad de rutas protegidas y contrato HTTP sin usar produccion ni credenciales reales.

## Tecnologia

La suite usa Playwright con un unico proyecto Chromium. Combina navegacion de navegador y peticiones HTTP desde Playwright para cubrir paginas publicas, formularios, redirecciones y endpoints JSON.

## Matriz ST-01 A ST-13

| Codigo | Caso | Tipo | Ruta |
| --- | --- | --- | --- |
| ST-01 | Health OK | HTTP | `/api/health` |
| ST-02 | Home renderiza | Navegacion | `/` |
| ST-03 | Menu catalogo | Interfaz | `/menu` |
| ST-04 | Detalle de producto | Interfaz | `/product/{id}` |
| ST-05 | Carrito vacio | Interfaz | `/cart` |
| ST-06 | Carrito local | Interfaz | `/cart` |
| ST-07 | Redirect shop | HTTP | `/shop` |
| ST-08 | Login UI | Interfaz | `/login` |
| ST-09 | Registro valida contrasena | Interfaz | `/sign-up` |
| ST-10 | Recuperacion UI | Interfaz | `/forgot-password` |
| ST-11 | OpenAPI general | HTTP | `/api-docs/openapi.json` |
| ST-12 | Checkout sin sesion | Navegacion | `/checkout` |
| ST-13 | Admin API bloquea | Seguridad HTTP | `/api/admin/products` |

## Datos Simulados

Los datos de catalogo se definen en `tests/smoke/fixtures/catalog.ts`. El servidor `tests/smoke/mock-supabase-server.mjs` expone respuestas REST/Auth minimas compatibles con las consultas reales de Supabase usadas por home, menu, detalle de producto y sesion nula.

El mock es de solo lectura. Las operaciones `POST`, `PUT`, `PATCH` y `DELETE` no contempladas responden error controlado y no simulan escrituras exitosas.

## Sin Produccion Ni Secretos

La suite no usa produccion, no usa credenciales reales y no ejecuta pagos, correos, creacion de usuarios, pedidos ni mutaciones reales de Supabase.

Las variables `NEXT_PUBLIC_*` utilizadas en Docker son placeholders publicos para compilacion y runtime local. No deben interpretarse como credenciales reales.

## Comandos Locales

Instalar navegadores de Playwright:

```bash
pnpm run smoke:install
```

Ejecutar smoke tests contra una app ya levantada en `http://127.0.0.1:3000`:

```bash
pnpm run smoke
```

Ejecutar en modo headed:

```bash
pnpm run smoke:headed
```

Abrir reporte HTML:

```bash
pnpm run smoke:report
```

## Ejecucion Local Con Docker

Flujo recomendado:

1. Iniciar el mock Supabase en el host.
2. Construir la imagen Docker con `NEXT_PUBLIC_SUPABASE_URL=http://host.docker.internal:54321`.
3. Iniciar el contenedor con `--add-host=host.docker.internal:host-gateway`.
4. Esperar `/__mock/health` y `/api/health`.
5. Esperar healthcheck Docker `healthy`.
6. Ejecutar `pnpm run smoke`.
7. Eliminar el contenedor y detener el mock.

## Resultados Esperados

Resultado esperado:

- 13 tests ejecutados
- 13 passed
- 0 failed
- 0 skipped

## Archivos Generados

Playwright genera:

- `playwright-report/`
- `test-results/smoke/`
- `test-results/smoke-results.xml`

Estos archivos estan excluidos de git.

## GitHub Actions

El workflow `CI - El Rico Piura` incorpora un job `smoke-tests` despues de `quality` y `docker`. El job instala Chromium, inicia el mock Supabase, construye una imagen Docker local, ejecuta los trece casos y sube reportes como artefactos.

El job no despliega ni publica imagenes.

## Interpretacion De Reportes

- El reporte HTML permite revisar capturas, trazas y video retenidos ante fallos.
- El JUnit `test-results/smoke-results.xml` permite integracion con visores CI.
- Los logs del contenedor se limitan a las ultimas 100 lineas en caso de fallo.

## Nota de red local

Durante la validacion local se puede pasar `--build-arg NPM_REGISTRY=https://registry.npmmirror.com` si el entorno local tiene timeout hacia `registry.npmjs.org`. Este mirror es una solucion temporal de diagnostico local; GitHub Actions no lo usa y el Dockerfile conserva `https://registry.npmjs.org` como valor predeterminado.
## Limitaciones

- No valida pagos reales.
- No valida envio real de correos.
- No crea usuarios reales.
- No crea pedidos reales.
- No prueba permisos con credenciales reales de cliente o administrador.
- No reemplaza pruebas end-to-end completas contra un entorno de staging controlado.

## Solucion De Problemas

Si falla el mock:

- Verificar que el puerto `54321` este libre.
- Revisar `/__mock/health`.
- Revisar las ultimas lineas del log del mock.

Si falla Docker:

- Revisar que Docker Desktop este disponible.
- Revisar `/api/health`.
- Revisar healthcheck `healthy`.
- Revisar solo las ultimas 100 lineas del contenedor.

Si falla Playwright:

- Ejecutar `pnpm run smoke:install`.
- Revisar `playwright-report/`.
- Confirmar que `SMOKE_BASE_URL` apunta a la aplicacion local.

## Evidencias

Evidencias que deben capturarse:

- Workflow verde en GitHub Actions.
- Resultado `13 passed`.
- Reporte HTML de Playwright.
- Archivo JUnit.
- Log de mock Supabase.
- Validacion de `/api/health`.
- Estado Docker `healthy`.

