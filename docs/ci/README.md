# CI/CD

## Objetivo

El pipeline de integracion continua valida que el proyecto pueda instalar dependencias de forma reproducible, pasar la verificacion TypeScript, compilar Next.js en modo produccion, construir una imagen Docker y ejecutar una validacion basica del contenedor.

El pipeline no despliega la aplicacion, no publica imagenes Docker y no modifica Vercel, Supabase ni la base de datos.

## Eventos

El workflow `CI - El Rico Piura` se ejecuta en:

- `push` sobre `main`
- `pull_request` sobre `main`
- `workflow_dispatch` para ejecucion manual desde GitHub Actions

## Job quality

El job `quality` usa Node 22 y pnpm 10.25.0.

Validaciones:

- Instalacion reproducible con `pnpm install --frozen-lockfile`
- Verificacion de tipos con `pnpm run typecheck`
- Build de Next.js con `pnpm run build`

Si la instalacion, el typecheck o el build fallan, el job falla y bloquea el pipeline.

## Job docker

El job `docker` depende de `quality` y valida la imagen sin publicarla.

Validaciones:

- Construccion de imagen con `docker build`
- Inicio del contenedor con `docker run`
- Disponibilidad de `http://127.0.0.1:3000/api/health`
- Contenido JSON de `/api/health`
- Respuesta de la pagina principal `/`
- Estado `healthy` del healthcheck Docker
- Ejecucion con usuario no root
- Comando de produccion `node server.js`

El contenedor se elimina al final del job con un paso `if: always()`.

## Variables Ficticias De CI

El workflow usa valores publicos ficticios para validar la compilacion:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `NEXT_PUBLIC_CULQI_PUBLIC_KEY`

Estos valores no son credenciales reales. Solo sirven para confirmar que el build puede completarse sin depender de secretos reales.

## Secretos

El pipeline no utiliza secretos de GitHub. Tampoco pasa secretos de servidor al contenedor, como claves service role de Supabase, claves privadas de Culqi o claves de Resend.

## Despliegue

Este pipeline no despliega en Vercel y no publica imagenes Docker. La integracion nativa de Vercel/v0 con GitHub permanece sin cambios y no se gestiona desde este workflow.

## Smoke Tests

No existe actualmente una suite local automatizada de 13 smoke tests dentro del repositorio.

El archivo `tests/load/carga-rico-piura.js` es una prueba k6 contra un despliegue externo. No debe ejecutarse como prueba obligatoria en cada pull request porque depende de red externa, disponibilidad del despliegue y genera carga sobre un entorno fuera del runner.

En una fase posterior se puede crear una suite local segura que levante la aplicacion en CI y valide rutas criticas sin credenciales reales.

## Evidencias En GitHub Actions

Evidencias recomendadas:

- Workflow verde en GitHub Actions
- Log de `pnpm install --frozen-lockfile`
- Log de `pnpm run typecheck`
- Log de `pnpm run build`
- Log de `docker build`
- Validacion de `/api/health`
- Validacion de la pagina principal
- Estado `healthy` del contenedor
- Resumen generado en `GITHUB_STEP_SUMMARY`

## Ejecucion Manual

Para ejecutar manualmente:

1. Abrir la pestana Actions en GitHub.
2. Seleccionar `CI - El Rico Piura`.
3. Usar `Run workflow`.
4. Elegir la rama.
5. Confirmar la ejecucion.

## Diagnostico

Si falla `quality`:

- Revisar si `pnpm-lock.yaml` esta sincronizado con `package.json`.
- Revisar errores de TypeScript.
- Revisar errores del build de Next.js.
- Confirmar que no se agregaron dependencias sin actualizar el lockfile.

Si falla `docker`:

- Revisar el paso de `docker build`.
- Revisar las ultimas 100 lineas de logs del contenedor.
- Confirmar que `/api/health` responde HTTP 200 y contiene los campos esperados.
- Confirmar que la pagina principal no responde HTTP 400 o superior.
- Confirmar que el healthcheck de Docker llega a `healthy`.
- Confirmar que la imagen ejecuta `node server.js` y no `next dev`.
