# Docker

## Objetivo

Esta configuracion permite ejecutar El Rico Piura como una imagen reproducible de Next.js para validacion local o despliegues alternativos. No reemplaza el despliegue actual de Vercel ni modifica Supabase.

## Arquitectura

- Un contenedor `web` ejecuta Next.js en modo production con `node server.js`.
- Supabase, Resend, Google Maps, Culqi, Cloudflare Turnstile y Vercel Analytics se consumen como servicios externos.
- No se levantan contenedores para base de datos, pasarela de pago, correo ni captcha.

## Archivos Creados

- `Dockerfile`
- `.dockerignore`
- `docker-compose.yml`
- `.env.docker.example`
- `app/api/health/route.ts`

## Requisitos

- Docker Desktop con soporte para `docker compose`.
- Variables de entorno disponibles localmente, por ejemplo mediante `.env.local`.
- `pnpm-lock.yaml` actualizado y consistente con `package.json`.

## Comandos

Construir la imagen:

```bash
docker compose --env-file .env.local build
```

Iniciar el servicio:

```bash
docker compose --env-file .env.local up -d
```

Consultar estado:

```bash
docker compose ps
```

Revisar logs:

```bash
docker compose logs --tail=100 web
```

Probar el endpoint de salud:

```bash
curl http://localhost:3000/api/health
```

Detener y eliminar el contenedor:

```bash
docker compose down
```

## Variables De Entorno

Las variables `NEXT_PUBLIC_*` se pasan como argumentos de build porque Next.js puede incorporarlas en el bundle cliente durante `next build`.

Los secretos de servidor se pasan solo como variables de runtime en `environment`. No deben declararse como `ARG`, no deben quedar incrustados en capas de la imagen y no deben imprimirse en logs.

Variables publicas de build:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `NEXT_PUBLIC_CULQI_PUBLIC_KEY`

Variables privadas de runtime:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CULQI_SECRET_KEY`
- `ORDER_EMAILS_ENABLED`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `RESTAURANT_NAME`

`.env.local` nunca debe incorporarse a la imagen ni subirse al repositorio. Usalo solo con `--env-file` o con un gestor de secretos del entorno de ejecucion.

## Solucion De Problemas

- Si `pnpm install --frozen-lockfile` falla, revisa que `pnpm-lock.yaml` este sincronizado con `package.json`.
- Si el build falla por variables publicas faltantes, completa las `NEXT_PUBLIC_*` necesarias en el archivo usado con `--env-file`.
- Si `/api/health` falla, revisa `docker compose ps` y `docker compose logs --tail=100 web`.
- Si una pagina que consulta Supabase falla en runtime, valida `SUPABASE_URL` y las claves requeridas sin imprimir sus valores.
- Si Culqi, Resend, Maps o Turnstile fallan, valida que sus variables existan y que el CSP permita los dominios externos configurados.

## Validacion

Comandos usados para validar:

```bash
pnpm run typecheck
docker version
docker compose version
docker compose --env-file .env.local config --quiet
docker compose --env-file .env.local build
docker compose --env-file .env.local up -d
docker compose ps
docker compose logs --tail=100 web
docker compose restart web
docker compose down
```

Docker queda como mecanismo alternativo y reproducible para ejecutar la aplicacion. El despliegue actual de Vercel permanece sin cambios.