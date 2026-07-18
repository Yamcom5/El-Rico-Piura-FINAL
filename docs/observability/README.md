# Observability

## Objetivo

Este proyecto usa logging tecnico estructurado para dejar evidencia operativa del comportamiento del servidor sin registrar secretos, credenciales ni payloads sensibles. Los logs se emiten como una linea JSON por evento para que puedan leerse desde Docker, GitHub Actions o un agregador externo en el futuro.

## Logs tecnicos y audit_logs

Los logs tecnicos del contenedor describen solicitudes, estado HTTP, duracion y errores operativos. Son efimeros y se consultan desde la salida del proceso.

`audit_logs` es auditoria persistente de negocio. Se usa para registrar cambios como creacion o actualizacion de productos, categorias, descuentos, extras, locales, cambios de estado de pedidos y eventos de pago. En este repositorio existen inserciones a `audit_logs`, pero no se encontro una migracion `CREATE TABLE public.audit_logs`; eso no afirma que la tabla no exista en Supabase, solo que su definicion no esta versionada aqui.

## Formato JSON

Cada evento debe emitirse como un unico JSON:

```json
{
  "timestamp": "2026-07-18T22:00:00.000Z",
  "level": "info",
  "service": "el-rico-piura",
  "environment": "production",
  "event": "api.health.ok",
  "requestId": "uuid-o-id-recibido",
  "method": "GET",
  "route": "/api/health",
  "status": 200,
  "durationMs": 4,
  "message": "Healthcheck completed successfully"
}
```

## Campos

- `timestamp`: fecha ISO-8601 del evento.
- `level`: severidad del log.
- `service`: nombre estable del servicio.
- `environment`: `NODE_ENV` o `development` si no esta definido.
- `event`: identificador estable del evento.
- `requestId`: identificador de correlacion.
- `method`: metodo HTTP.
- `route`: ruta logica sin query strings sensibles.
- `status`: estado HTTP.
- `durationMs`: duracion redondeada y no negativa.
- `message`: descripcion segura y breve.

## Niveles

- `info`: solicitudes exitosas o estados esperados.
- `warn`: rechazos controlados, validaciones fallidas o configuracion incompleta no fatal.
- `error`: fallos inesperados o dependencias criticas no disponibles.

## x-request-id

El logger reutiliza `x-request-id` cuando llega en la solicitud y es seguro: no vacio, maximo 128 caracteres y sin saltos de linea. Si no existe o es invalido, genera `crypto.randomUUID()`.

Las rutas instrumentadas devuelven `x-request-id` en la respuesta para permitir correlacion entre cliente, respuesta y logs del contenedor.

## Sanitizacion

`sanitizeLogData()` recorre objetos y arreglos con limites de profundidad, cantidad de claves y tamano de texto. Convierte errores a `{ name, message }`, evita referencias circulares, no registra `Request`, `Response` ni `Headers` completos, y redacta claves sensibles con `[REDACTED]`.

## Datos que nunca deben registrarse

No registrar contrasenas, cookies completas, `Authorization`, tokens, claves Supabase, service role, claves Culqi, claves Resend, captcha tokens, datos completos de pago, `sourceId`, tarjetas, CVV, emails completos, telefonos, direcciones completas ni payloads completos de solicitudes.

## Eventos implementados

- `api.health.ok`: `GET /api/health` completo correctamente con nivel `info`.
- `api.admin.products.denied`: `GET /api/admin/products` rechazado por sesion ausente o invalida con nivel `warn`.

## Comandos de validacion

```powershell
git diff --check
corepack pnpm run typecheck
corepack pnpm run build
```

## Logs con Docker

Con el servicio levantado, consultar las ultimas lineas del contenedor:

```powershell
docker compose logs --tail=100 web
```

Para evidencias, filtrar visualmente o con herramientas locales solo las lineas de los eventos `api.health.ok` y `api.admin.products.denied`. No copiar logs que contengan datos privados.

## Limitaciones actuales

La instrumentacion inicial cubre dos rutas seguras para evidencia academica. No reemplaza todavia todos los `console.warn` y `console.error` existentes en Culqi, Resend, emails, webhooks o auditoria persistente.

## Mejoras futuras

- Reemplazar logs de Culqi por eventos `payment.charge.failed` y `payment.webhook.failed` con redaccion fuerte.
- Reemplazar logs de Resend por eventos `order.email.skipped`, `order.email.failed` y `order.email.audit_failed`.
- Instrumentar `POST /api/checkout` sin registrar items completos, direcciones ni notas completas.
- Agregar requestId a mas respuestas API.
- Vincular eventos tecnicos con `audit_logs` solo por IDs no sensibles cuando exista una razon de negocio.

## Evidencias

- `EV-LOG-01`: log JSON de `api.health.ok` para una solicitud exitosa.
- `EV-LOG-02`: log JSON de `api.admin.products.denied` para un acceso administrativo rechazado.
- `EV-LOG-03`: captura del codigo de `lib/observability/logger.ts` y de esta politica de redaccion.