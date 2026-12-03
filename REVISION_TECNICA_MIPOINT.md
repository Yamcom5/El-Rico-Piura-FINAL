# Revision Tecnica MiPoint

Fecha de revision: 2026-07-20  
Repositorio inspeccionado: `C:\Users\Said\Desktop\Proyectos\El-Rico-Piura-main`

## 1. Resumen ejecutivo

No fue posible leer ni contrastar el documento `MiPoint_Especificacion_Tecnica.docx` porque no existe en el repositorio inspeccionado. La busqueda recursiva de `*.docx` no devolvio resultados y la busqueda textual de `MiPoint` tampoco encontro coincidencias.

El repositorio actual no corresponde a una implementacion MiPoint basada en SOA/microservicios con FastAPI, PostgreSQL, Redis, RabbitMQ y Kong. La implementacion real verificada es una aplicacion monolitica Next.js App Router para `El Rico Piura`, con un unico contenedor Docker `web`, Supabase como backend externo, Resend para correos, Culqi para pagos, Cloudflare Turnstile opcional, Google Maps opcional y documentacion Swagger interna.

Conclusion principal: toda afirmacion de la ficha sobre `customer-service`, `space-catalog-service`, `booking-service`, `notification-service`, Kong Gateway, RabbitMQ, Redis, PostgreSQL local, Prometheus, Grafana, SQLAlchemy, Alembic, FastAPI o Twilio queda como no verificada o no encontrada en este workspace.

## 2. Alcance y metodologia

Alcance real ejecutado:

- Inventario de archivos del repositorio mediante `rg --files` y `Get-ChildItem`.
- Busqueda explicita de `MiPoint_Especificacion_Tecnica.docx`.
- Busqueda de tecnologias y componentes esperados: MiPoint, FastAPI, Kong, RabbitMQ, Redis, PostgreSQL, SQLAlchemy, Alembic, aio-pika, python-jose, bcrypt, Twilio, Prometheus, Grafana.
- Lectura de `package.json`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `.env.docker.example`, `.github/workflows/ci.yml`, rutas API principales, librerias Supabase, pagos, emails, seguridad, migraciones y pruebas.
- No se ejecutaron builds ni pruebas porque la tarea era de inspeccion documental y no de validacion de runtime.

Limitaciones:

- No se encontro `MiPoint_Especificacion_Tecnica.docx`; por tanto no se pudo extraer contenido del DOCX ni listar todas sus afirmaciones literales.
- El esquema base de Supabase no esta completo en migraciones locales. Varias tablas son usadas por codigo, pero sus definiciones exactas no aparecen en `supabase/migrations`.
- No se inspecciono el estado real de servicios externos Supabase, Vercel, Resend, Culqi, Maps o Turnstile.
- No se revelan secretos. `.env.local` existe localmente, pero no fue leido ni expuesto.

## 3. Estructura del repositorio

Carpetas principales verificadas:

| Carpeta | Funcion real | Estado | Evidencia |
|---|---|---|---|
| `app/` | Next.js App Router: paginas, API routes, docs Swagger, auth, admin, tienda | Implementado | `app/api/checkout/route.ts:23`, `app/api/health/route.ts:6`, `app/menu/page.tsx:6` |
| `components/` | Componentes UI reutilizables, auth y admin | Implementado | `components/v2/admin/orders-table.tsx`, `components/v2/menu-browser.tsx` |
| `lib/` | Logica de Supabase, catalogo, ordenes, emails, pagos, seguridad | Implementado | `lib/supabase/config.ts:1`, `lib/order-emails.ts:347`, `lib/payments/culqi-client.ts:12` |
| `supabase/migrations/` | Migraciones parciales y funciones SQL Supabase | Parcial | `supabase/migrations/202606190001_create_order_email_events.sql:1`, `supabase/migrations/202606200003_add_culqi_payment_fields.sql:9` |
| `tests/` | Smoke tests Playwright y prueba k6 | Implementado parcial | `tests/smoke/smoke.spec.ts:42`, `tests/load/carga-rico-piura.js:6` |
| `docs/` | Docker, CI, observabilidad, monitoreo simulado y Power BI | Implementado documental | `docs/docker/README.md:1`, `docs/observability/README.md:23` |
| `.github/workflows/` | CI de typecheck, build, Docker runtime y smoke tests | Implementado | `.github/workflows/ci.yml` |

Elementos MiPoint solicitados:

| Elemento buscado | Resultado | Evidencia |
|---|---|---|
| `MiPoint_Especificacion_Tecnica.docx` | No encontrado | `Get-ChildItem -Recurse -Force -Filter *.docx` sin resultados |
| Microservicios FastAPI | No encontrados | Busqueda `FastAPI`, `uvicorn`, `SQLAlchemy`, `Alembic` sin coincidencias activas |
| `customer-service`, `space-catalog-service`, `booking-service`, `notification-service` | No encontrados | Busqueda textual sin coincidencias |
| Kong/RabbitMQ/Redis/PostgreSQL Compose | No encontrados | `docker-compose.yml` define solo `web` |
| Coleccion Postman | No encontrada | `rg --files` no mostro `postman_collection`, `.postman_collection.json` ni similar |
| Contratos OpenAPI exportados | Implementados como rutas dinamicas Next.js | `app/api-docs/openapi.ts:557`, `app/api-docs/openapi.json/route.ts:4` |
| OWASP ZAP | No encontrado | Busqueda `zap|owasp|High|Medium|Low|Informational` sin evidencias ZAP |

## 4. Arquitectura real

Arquitectura implementada: aplicacion web Next.js monolitica desplegable como un contenedor Node, con Supabase externo para autenticacion y datos.

Flujo general real:

- Cliente web accede a rutas Next.js.
- Server Components y API routes crean clientes Supabase con `@supabase/ssr`.
- Autenticacion y sesiones son gestionadas por Supabase Auth.
- Admin se autoriza leyendo `profiles.role = 'administrador'`.
- Checkout llama la funcion SQL `create_checkout_order` por RPC Supabase.
- Emails de pedidos se envian directamente desde el proceso Next.js usando Resend.
- Pagos Culqi se ejecutan desde API route Next.js y webhook Next.js.
- Docker solo empaqueta la app web; no levanta base de datos ni broker.

Evidencia:

- `package.json` declara `next: 16.2.6`, `react: ^19`, `@supabase/ssr: ^0.10.3`, `@supabase/supabase-js: ^2.106.0`, `resend: ^6.14.0`.
- `Dockerfile:1-47` usa `node:22-bookworm-slim`, ejecuta `pnpm run build`, expone `3000` y arranca `node server.js`.
- `docker-compose.yml` define un unico servicio `web` con puerto `3000:3000`.
- `lib/supabase/server.ts:10-37` crea cliente SSR por solicitud.
- `app/api/checkout/route.ts:92-99` llama `supabase.rpc('create_checkout_order', ...)`.

## 5. Inventario de componentes

| Componente | Nombre real | Funcion | Estado | Evidencia |
|---|---|---|---|---|
| Frontend/web | Next.js app `my-project` | Sitio de restaurante, menu, carrito, checkout, admin | Implementado | `package.json`, `app/page.tsx`, `app/menu/page.tsx`, `app/admin/page.tsx` |
| API interna | Next.js Route Handlers | Checkout, admin CRUD, auth, pagos, webhook, health, docs | Implementado | `app/api/checkout/route.ts:23`, `app/auth/sign-in/route.ts:20`, `app/api/payments/culqi/charge/route.ts:11` |
| Auth | Supabase Auth | Login, sesion, signup/reset desde cliente Supabase | Implementado | `app/auth/sign-in/route.ts:71-75`, `lib/supabase/server.ts:15-37` |
| Admin auth | `requireAdmin()` | Verifica usuario y rol `administrador` | Implementado | `lib/admin-auth.ts:4-25` |
| Base de datos | Supabase externo | Tablas usadas por PostgREST/RPC | Implementado externo, esquema local parcial | `lib/supabase/config.ts:1-8`, `supabase/migrations` |
| Emails | Resend SDK | Emails de eventos de pedido | Implementado configurable | `lib/order-emails.ts:347-383` |
| Pagos | Culqi API | Cargo online y webhook verificado por reconsulta | Implementado | `lib/payments/culqi-client.ts:12-55`, `app/api/webhooks/culqi/route.ts:16-84` |
| Observabilidad | Logger JSON propio | Logs estructurados para health/admin denied | Parcial | `app/api/health/route.ts:19-26`, `docs/observability/README.md:92` |
| Swagger/OpenAPI | `app/api-docs` | Documentacion interna | Implementado | `app/api-docs/openapi.ts:557`, `app/api-docs/swagger-doc.tsx:57` |
| customer-service | No existe | N/A | No encontrado | Busqueda textual sin coincidencias |
| space-catalog-service | No existe | N/A | No encontrado | Busqueda textual sin coincidencias |
| booking-service | No existe | N/A | No encontrado | Busqueda textual sin coincidencias |
| notification-service | No existe como microservicio | Email/notificaciones son funciones dentro de Next.js | No encontrado como servicio | `lib/order-emails.ts`, `lib/order-events.ts` |
| Kong Gateway | No existe | N/A | No encontrado | `docker-compose.yml` sin servicio Kong |
| RabbitMQ | No existe | N/A | No encontrado | Busqueda `rabbit`, `aio-pika`, `pika` sin implementacion |
| Redis | No existe | N/A | No encontrado | Busqueda `redis` sin implementacion activa |
| Prometheus/Grafana | No existen | N/A | No encontrado | Busqueda sin configuracion activa |

## 6. Docker, red, puertos y volumenes

Tabla real de Docker:

| Componente | Contenedor | Imagen/version | Puerto interno | Puerto host | Red | Volumenes | Dependencias | Evidencia |
|---|---|---|---|---|---|---|---|---|
| Web Next.js | `web` en Compose; CI usa `el-rico-piura-ci`/`el-rico-piura-smoke-app` | Build local desde `Dockerfile`; base `node:22-bookworm-slim` | `3000` | `3000` | Red default generada por Docker Compose; no se declara nombre fijo | Ninguno declarado | Servicios externos por variables; no `depends_on` | `docker-compose.yml`, `Dockerfile:42-47`, `.github/workflows/ci.yml` |

Hallazgos Docker:

- No existe red declarada llamada `soa-bus_default`. Si se ejecuta Compose sin `name`, Docker generara una red default basada en el nombre del proyecto/directorio.
- No hay contenedores PostgreSQL, Redis, RabbitMQ, Kong, Prometheus ni Grafana.
- No hay volumenes persistentes declarados.
- No hay TLS en Dockerfile/Compose. La app sirve HTTP en `3000`; HTTPS dependeria de Vercel u otro proxy externo no configurado aqui.
- `restart: unless-stopped`, `init: true` y healthcheck estan configurados en `docker-compose.yml`.
- CI valida que el contenedor no corra como root y que use `node server.js`.

Variables de entorno reales:

- Publicas/build: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_CULQI_PUBLIC_KEY`.
- Runtime privadas: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CULQI_SECRET_KEY`, `ORDER_EMAILS_ENABLED`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESTAURANT_NAME`.
- Evidencia: `.env.example`, `.env.docker.example`, `docker-compose.yml`, `lib/supabase/config.ts:1-8`, `lib/payments/culqi-config.ts:2-5`, `lib/order-emails.ts:63,350-351`.

## 7. API Gateway

No hay Kong Gateway ni configuracion equivalente.

| Ruta publica | Servicio destino | URL interna | Autenticacion | Plugins | Evidencia |
|---|---|---|---|---|---|
| No aplica | No aplica | No aplica | No aplica | No aplica | `docker-compose.yml` solo define `web`; no existen archivos declarativos Kong |

Verificaciones Kong:

- Version real: no encontrada.
- Modo DB-less: no encontrado.
- Archivo declarativo: no encontrado.
- Servicios registrados, rutas, upstreams, targets: no encontrados.
- Plugins JWT, CORS, rate limiting, response transformer: no encontrados en Kong.
- Consumers/credentials/key_claim_name/exp: no encontrados en Kong.
- Descubrimiento dinamico: no implementado.
- Servicios detras de Kong: Customer, Space Catalog, Booking y Notification no existen detras de Kong.

## 8. Seguridad

Matriz de controles:

| Control | Afirmacion de ficha MiPoint | Implementacion real | Estado | Evidencia | Correccion recomendada para ficha |
|---|---|---|---|---|---|
| JWT propio | No verificable sin DOCX; el pedido menciona seguridad JWT | No hay emision JWT propia con `python-jose`; se usa Supabase Auth | Incorrecto si la ficha afirma JWT propio | `app/auth/sign-in/route.ts:71-75`, `package.json` sin `python-jose` | Indicar "autenticacion delegada a Supabase Auth; tokens/sesiones gestionados por Supabase" |
| Algoritmo JWT | No verificable | No se define algoritmo propio | No encontrado | Sin dependencias `python-jose`, sin `jwt.encode` propio | No afirmar algoritmo local |
| Issuer/audience/iat/exp/jti | No verificable | No se emiten ni validan localmente esos claims | No encontrado | Sin codigo de JWT propio | No afirmar claims locales |
| Revocacion por jti en Redis | No verificable | Redis no existe; logout usa Supabase client | No encontrado | Busqueda `redis` sin implementacion; `components/v2/header.tsx:49` signOut | Eliminar o marcar no implementado |
| Roles | Si se afirma RBAC | Admin lee `profiles.role` y requiere `administrador` | Implementado | `lib/admin-auth.ts:15-22` | Documentar rol real `administrador` |
| Admin 401/403 | Si se afirma proteccion admin | `requireAdmin()` devuelve 401 no autenticado y 403 no autorizado | Implementado | `lib/admin-auth.ts:11-22` | Correcto para admin Next.js |
| Rate limiting | Si se afirma distribuido/Redis/Kong | Login usa `Map` en memoria por email+IP; no distribuido | Parcial | `app/auth/sign-in/route.ts:6-13`, `:36-49`, `:77-105` | Documentar limitacion: memoria por instancia |
| Password hashing | Si se afirma bcrypt local | No hay bcrypt local; Supabase gestiona credenciales | No encontrado local | `package.json` sin bcrypt; login por Supabase Auth | No afirmar bcrypt local |
| API key interna | Si se afirma | No encontrada | No encontrado | Busqueda sin cabecera API key interna | Eliminar o marcar faltante |
| CORS | Si se afirma Kong CORS | No hay configuracion CORS en Kong; Next puede heredar defaults | No encontrado | Sin Kong; `next.config.mjs` debe revisarse para headers generales | No afirmar CORS gateway |
| Cabeceras seguridad | Si se afirma | Hay `next.config.mjs`; se requiere revision especifica si se quiere certificar cada header | Parcial/no verificado en esta pasada | `next.config.mjs` existe | Incorporar solo headers realmente configurados |
| HTTPS/TLS | Si se afirma en Docker local | No configurado en Docker/Compose; posible por Vercel externo | Configurado externamente no verificado | `docker-compose.yml` `3000:3000`; docs Docker indican Vercel actual | Separar local HTTP de despliegue externo |
| Gestion de secretos | Si se afirma | `.env.example` y `.env.docker.example` rastreados; `.env.local` existe local pero no esta en git | Parcial | `git ls-files` solo lista examples; `Get-ChildItem` muestra `.env.local` | Mantener secretos fuera de git; no publicar valores reales |
| Proveedores externos | Si se afirma Resend/Culqi/Turnstile/Maps | Configurados por variables y codigo | Implementado configurable | `.env.example`; `lib/order-emails.ts:350-383`; `lib/payments/culqi-client.ts:18` | Documentar dependencias externas reales |

Riesgos:

- `.env.local` existe en el workspace; aunque no esta rastreado por git, debe protegerse y no compartirse.
- Login rate limiting no es distribuido y se pierde al reiniciar o escalar instancias.
- Webhook Culqi no usa HMAC documentado; el codigo mitiga reconsultando el cargo a Culqi, segun comentario y flujo en `app/api/webhooks/culqi/route.ts:6-31`.

## 9. Bases de datos y diccionario real

Arquitectura real de datos:

- No hay contenedores PostgreSQL en Docker Compose.
- La aplicacion usa Supabase externo por URL y claves.
- No hay SQLAlchemy, Alembic ni `Base.metadata.create_all`.
- Migraciones locales son parciales: `order_email_events`, hardening de auth/email events, pickup locations, columnas geo, Culqi y funciones `create_checkout_order`.

Tablas usadas activamente desde codigo:

| Tabla | Uso real | Definicion local completa | Evidencia |
|---|---|---|---|
| `profiles` | Perfil/rol de usuario | Parcial; trigger/insert en migracion hardening | `lib/admin-auth.ts:15-22`, `app/auth/sign-in/route.ts:110-123`, `supabase/migrations/202606190002_harden_auth_and_email_events.sql:8` |
| `orders` | Pedidos de cliente/admin | No completa localmente | `app/api/checkout/route.ts:111`, `app/api/admin/orders/[id]/route.ts:36-49`, `lib/v2/admin.ts:119` |
| `order_items` | Items de pedido | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:236` |
| `order_item_extras` | Extras comprados | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:236` |
| `payments` | Pagos y estado Culqi | Parcial por alter table | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:5`, `app/api/payments/culqi/charge/route.ts:42-79` |
| `products` | Catalogo | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:128`, `lib/v2/admin.ts:228` |
| `categories` | Categorias | No completa localmente | `lib/v2/admin.ts:229`, `app/api/admin/categories/route.ts` |
| `extras` | Extras de productos | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:158`, `app/api/admin/extras/route.ts` |
| `product_extras` | Asignacion producto-extra | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:149`, `app/api/admin/product-extras/route.ts` |
| `category_extras` | Asignacion categoria-extra | No completa localmente | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:153`, `app/api/admin/extra-assignments/route.ts` |
| `addresses` | Direcciones | Parcial por columnas geo | `supabase/migrations/202606200001_add_address_geo_columns.sql:3`, `app/checkout/page.tsx:60-62` |
| `pickup_locations` | Locales de recojo | Definicion local completa de tabla nueva | `supabase/migrations/202606200002_add_pickup_locations.sql:4-31` |
| `order_email_events` | Idempotencia de emails | Definicion local | `supabase/migrations/202606190001_create_order_email_events.sql:1-21`, `lib/order-emails.ts:141-175` |
| `notifications` | Notificaciones internas a usuario | No completa localmente | `lib/order-events.ts:42-46` |
| `audit_events` | Auditoria | No completa localmente | `lib/order-events.ts:25-39` |

Comparacion contra tablas MiPoint mencionadas en la solicitud:

### `customers_db.users`

| Campo en ficha | Campo real | Tipo ficha | Tipo real | Restricciones reales | Estado | Evidencia |
|---|---|---|---|---|---|---|
| users | No existe base `customers_db` ni tabla local `users` | No verificable | Supabase Auth externo | No disponible localmente | No encontrado | Sin migraciones ni modelos MiPoint |

### `customers_db.profiles`

| Campo en ficha | Campo real | Tipo ficha | Tipo real | Restricciones reales | Estado | Evidencia |
|---|---|---|---|---|---|---|
| profiles | `profiles.role` se usa para admin | No verificable | No definido completo localmente | Rol esperado `administrador` | Parcial | `lib/admin-auth.ts:15-22`, `app/auth/sign-in/route.ts:110-123` |

### `catalog_db.spaces`, `availability`, `photos`

No existen `catalog_db`, `spaces`, `availability` ni `photos`. El dominio real es comida/productos/categorias/extras, no espacios/reservas.

| Campo en ficha | Campo real | Tipo ficha | Tipo real | Restricciones reales | Estado | Evidencia |
|---|---|---|---|---|---|---|
| `precio_hora` | No existe | No verificable | N/A | N/A | No encontrado | Busqueda sin coincidencias |
| `fecha`, `hora_inicio`, `hora_fin` | No existen como disponibilidad de espacios | No verificable | N/A | N/A | No encontrado | Sin Catalog Service |
| Estados de `spaces` | No existen | No verificable | N/A | N/A | No encontrado | Sin tabla `spaces` |

### `bookings_db.bookings`, `booking_status_history`

No existe `bookings_db` ni reservas de espacios. El repositorio maneja `orders` de restaurante.

| Campo en ficha | Campo real | Tipo ficha | Tipo real | Restricciones reales | Estado | Evidencia |
|---|---|---|---|---|---|---|
| Estado `PAGADA` | No existe en ordenes; pagos usan `paid`, `failed`, `processing`, `pending` | No verificable | Texto en tabla `payments` | Segun SQL y codigo | Incorrecto si se afirma pago/reserva MiPoint | `supabase/migrations/202606200003_add_culqi_payment_fields.sql:267`, `app/api/payments/culqi/charge/route.ts:74-98` |
| `booking_status_history` | No existe | No verificable | N/A | N/A | No encontrado | Busqueda sin coincidencias |

### `notifications_db.notification_logs`

No existe `notifications_db` ni `notification_logs`. Existe `order_email_events`.

| Campo en ficha | Campo real | Tipo ficha | Tipo real | Restricciones reales | Estado | Evidencia |
|---|---|---|---|---|---|---|
| `notification_logs` | `order_email_events` | No verificable | SQL local | Unique `(order_id, event_type)` | Incorrecto si se afirma `notification_logs` | `supabase/migrations/202606190001_create_order_email_events.sql:1-21` |
| `recipient_email` usado para SMS | No encontrado | No verificable | N/A | N/A | No encontrado | Sin Twilio/SMS |

Servicios con Alembic/create_all:

- Alembic: no encontrado.
- SQLAlchemy: no encontrado.
- `Base.metadata.create_all`: no encontrado.
- Supabase SQL migrations: presentes parcialmente.

## 10. Concurrencia y prevencion de dobles reservas

No existe implementacion de reservas MiPoint ni lock Redis.

Verificaciones solicitadas:

| Aspecto | Implementacion real | Estado | Evidencia |
|---|---|---|---|
| Lock Redis | No existe Redis ni comandos `SET NX` | No encontrado | Busqueda `redis`, `SET NX`, lock sin resultados relevantes |
| Clave exacta de lock | No existe | No encontrado | Sin Booking/Catalog services |
| Bloqueo en Catalog | No existe catalogo de espacios | No encontrado | Sin `space-catalog-service` |
| Constraints de doble reserva | No verificables; no hay tablas booking | No encontrado | Sin `bookings` |
| Respuesta 409 por doble reserva | No encontrada para reservas | No encontrado | Rutas API reales no contienen booking |
| Pruebas de concurrencia | No hay pruebas de doble reserva | No encontrado | `tests/smoke/smoke.spec.ts`, `tests/load/carga-rico-piura.js` no cubren reservas |

Flujos solicitados:

1. Crear reserva: no implementado.
2. Confirmar reserva: no implementado.
3. Detectar doble reserva: no implementado.
4. Cancelar y liberar franja: no implementado.

Matiz necesario: cualquier afirmacion de la ficha "impide dobles reservas" no esta demostrada en este repositorio.

## 11. RabbitMQ y eventos

No existe RabbitMQ ni bus de eventos AMQP.

Matriz de eventos solicitados:

| Evento | Exchange | Routing key | Productor | Consumidor | Payload | Uso real | Evidencia |
|---|---|---|---|---|---|---|---|
| `user.registered` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `user.updated` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `user.role_updated` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `space.created` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `space.activated` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `space.deactivated` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `space.availability_updated` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `booking.created` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `booking.confirmed` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `booking.cancelled` | No existe | No existe | No encontrado | No encontrado | No encontrado | No implementado | Busqueda sin coincidencias |
| `payment_events` | No exchange | No routing key | Pago Culqi registra `audit_events` y tabla `payments`, no AMQP | No consumidor | N/A | Declaracion AMQP no encontrada | `app/api/payments/culqi/charge/route.ts:74-91` |
| `order.created` | No AMQP | No routing key | API checkout llama email directo | `sendOrderEmailForEvent` en proceso web | `orderId`, `eventType` | Implementado como llamada directa, no bus | `app/api/checkout/route.ts:105-108`, `lib/order-emails.ts:347` |
| `order.status.*` | No AMQP | No routing key | Admin update llama email directo | `sendOrderEmailForEvent` en proceso web | `orderId`, `eventType` | Implementado como llamada directa, no bus | `app/api/admin/orders/[id]/route.ts:76-85` |

Notification Service:

- No existe como servicio independiente.
- No esta detras de Kong.
- No expone API publica de negocio.
- No expone `8004`.
- No expone `/health` ni `/metrics` propios.
- La unica ruta `/api/health` pertenece a la app web y devuelve `service: 'el-rico-piura'`.
- No consume eventos AMQP; el envio de emails se ejecuta por llamadas directas desde checkout/admin.

Idempotencia real de emails:

- Se usa tabla `order_email_events`.
- Se crea indice unico `(order_id, event_type)`.
- `lib/order-emails.ts` registra eventos y salta duplicados.
- Estados y detalles exactos deben revisarse en el archivo completo si se va a certificar el ciclo de error; evidencia minima: `lib/order-emails.ts:141-175`, `:347-409`, `supabase/migrations/202606190001_create_order_email_events.sql:14-21`.

## 12. APIs

APIs reales principales:

| Metodo | Ruta interna | Ruta via Kong | Servicio | Auth | Rol | Request/Response | Codigos | Evidencia | En ficha MiPoint |
|---|---|---|---|---|---|---|---|---|---|
| GET | `/api/health` | No aplica | web | No | No | JSON status/service/timestamp/environment | 200 | `app/api/health/route.ts:6-28` | No corresponde |
| POST | `/auth/sign-in` | No aplica | web | Email/password Supabase | No | `{redirectTo}` | 400, 401, 429, 500, 200 | `app/auth/sign-in/route.ts:20-133` | No corresponde |
| GET | `/auth/session` | No aplica | web | Cookie Supabase | No | `{user}` | 200 | `app/auth/session/route.ts:4` | No corresponde |
| GET | `/auth/callback` | No aplica | web | Supabase code exchange | No | Redirect | 302 | `app/auth/callback/route.ts:5-18` | No corresponde |
| POST | `/api/checkout` | No aplica | web | Supabase user | Cliente | `addressId/pickupLocationId/deliveryType/paymentMethod/items/notes` -> `orderId,total?` | 400,401,200 | `app/api/checkout/route.ts:23-115` | No corresponde a bookings |
| POST | `/api/payments/culqi/charge` | No aplica | web | Supabase user | Cliente | `orderId/sourceId/email` -> `{status:'paid'}` | 400/401/500/200 segun codigo | `app/api/payments/culqi/charge/route.ts:11-98` | No corresponde |
| POST | `/api/webhooks/culqi` | No aplica | web | Reconsulta Culqi, no firma local | Externo | Webhook Culqi | 200, 500, 502 | `app/api/webhooks/culqi/route.ts:16-84` | No corresponde |
| GET/POST | `/api/admin/products` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Productos | 401,403,400,500,200 | `app/api/admin/products/route.ts:8-96`, `lib/admin-auth.ts:4-25` | No corresponde |
| PUT/DELETE | `/api/admin/products/{id}` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Producto | 401,403,400,500,200 | `app/api/admin/products/[id]/route.ts` | No corresponde |
| GET/POST | `/api/admin/categories` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Categorias | 401,403,400,500,200 | `app/api/admin/categories/route.ts` | No corresponde |
| PUT/DELETE | `/api/admin/categories/{id}` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Categoria | 401,403,400,500,200 | `app/api/admin/categories/[id]/route.ts` | No corresponde |
| PUT | `/api/admin/orders/{id}` | No aplica | web | Supabase + `requireAdmin` | `administrador` | `{status}` -> `{ok:true}` | 400,401,403,404,500,200 | `app/api/admin/orders/[id]/route.ts:20-88` | No corresponde |
| GET/POST | `/api/admin/extras` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Extras | 401,403,400,500,200 | `app/api/admin/extras/route.ts` | No corresponde |
| PUT/DELETE | `/api/admin/extras/{id}` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Extra | 401,403,400,500,200 | `app/api/admin/extras/[id]/route.ts` | No corresponde |
| GET/POST | `/api/admin/discounts` | No aplica | web | Supabase + `requireAdmin` | `administrador` | Descuentos | 401,403,400,500,200 | `app/api/admin/discounts/route.ts` | No corresponde |
| GET | `/api-docs/openapi.json` | No aplica | web | No | No | OpenAPI | 200 | `app/api-docs/openapi.json/route.ts:4-5` | No corresponde |

OpenAPI:

- Version real: `3.0.3`, no `3.1`.
- Swagger UI cargado desde `https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js`.
- Evidencia: `app/api-docs/openapi.ts:557`, `app/api-docs/swagger-doc.tsx:48-61`.

## 13. Requerimientos funcionales

### REQ.01 Registro de usuario y emision JWT

Estado en repo actual: registro/login implementado con Supabase Auth, no con JWT propio MiPoint.

- Registro UI: `app/sign-up/page.tsx` usa `createClient()` de Supabase.
- Login API: `app/auth/sign-in/route.ts:71-75` llama `supabase.auth.signInWithPassword`.
- Rate limit: memoria local `attempts` en `app/auth/sign-in/route.ts:6-13`.
- Salida: redirect a `/admin` si `profiles.role === 'administrador'`, si no `/`.
- Diferencia con ficha MiPoint: no hay emision JWT propia, claims propios ni revocacion Redis.

### REQ.02 Publicacion, busqueda y disponibilidad de espacios

Estado en repo actual: no implementado. Existe catalogo de productos de restaurante.

- Menu: `app/menu/page.tsx:6-13`.
- Catalogo: `lib/v2/catalog.ts`.
- Admin productos/categorias/extras: `app/admin/products/page.tsx`, `app/api/admin/products/route.ts`, `app/api/admin/categories/route.ts`, `app/api/admin/extras/route.ts`.
- No hay espacios, disponibilidad horaria, fotos de espacios ni locks.

### REQ.03 Creacion, confirmacion y cancelacion de reservas

Estado en repo actual: no implementado como reservas. Existe checkout de pedidos.

- Crear pedido: `app/api/checkout/route.ts:23-115`.
- Estados de pedido permitidos: `pending`, `confirmed`, `preparing`, `in_transit`, `delivered`, `cancelled` en `app/api/admin/orders/[id]/route.ts:11-18`.
- Cambio de estado admin: `app/api/admin/orders/[id]/route.ts:20-88`.
- No hay confirmacion/cancelacion de booking ni historial `booking_status_history`.

### REQ.04 Envio idempotente de notificaciones por eventos

Estado en repo actual: parcial, pero no por RabbitMQ ni notification-service.

- Emails: `sendOrderEmailForEvent` en `lib/order-emails.ts:347-409`.
- Eventos soportados: `order.created`, `order.status.pending`, `order.status.confirmed`, `order.status.preparing`, `order.status.in_transit`, `order.status.delivered`, `order.status.cancelled` en `lib/order-emails.ts:5-11`.
- Idempotencia: `order_email_events` con indice unico `(order_id, event_type)` en `supabase/migrations/202606190001_create_order_email_events.sql:14-15`.
- Notificacion interna usuario: `createUserNotification` inserta en `notifications` en `lib/order-events.ts:42-46`.
- No hay RabbitMQ, consumer, ack/nack, retry, DLQ ni Twilio.

## 14. Versiones tecnologicas

| Tecnologia | Version indicada en ficha | Version encontrada | Archivo fuente | Estado |
|---|---|---|---|---|
| FastAPI | 0.115.5 | No encontrada | Sin `requirements.txt`/`pyproject.toml` FastAPI | No implementado |
| SQLAlchemy | 2.0.36 | No encontrada | Sin dependencia | No implementado |
| Alembic | 1.14.0 | No encontrada | Sin dependencia | No implementado |
| Pydantic | 2.10.3 | No encontrada | Sin dependencia | No implementado |
| PostgreSQL | 16-alpine | No encontrada en Docker | `docker-compose.yml` sin postgres | No implementado local |
| Redis | 7-alpine | No encontrada | Sin Compose/dependencia | No implementado |
| RabbitMQ | 3.13-management | No encontrada | Sin Compose/dependencia | No implementado |
| aio-pika | 9.4.3 | No encontrada | Sin dependencia | No implementado |
| Kong | 3.8 | No encontrado | Sin Compose/config | No implementado |
| python-jose | 3.4.0 | No encontrada | Sin dependencia | No implementado |
| bcrypt | 4.2.1 | No encontrada | Sin dependencia | No implementado local |
| Resend | 2.5.1 | `^6.14.0` | `package.json` | Desactualizado si ficha dice 2.5.1 |
| Twilio | 9.4.4 | No encontrada | `package.json` sin Twilio | No implementado |
| Prometheus | No verificable | No encontrado | Sin config | No implementado |
| Grafana | No verificable | No encontrado | Sin config | No implementado |
| Node.js | No especificado | 22 | `Dockerfile`, `.github/workflows/ci.yml` | Implementado |
| pnpm | No especificado | 10.25.0 | `package.json`, `Dockerfile`, CI | Implementado |
| Next.js | No especificado | 16.2.6 | `package.json` | Implementado |
| React | No especificado | ^19 | `package.json` | Implementado |
| Supabase JS | No especificado | ^2.106.0 | `package.json` | Implementado |
| @supabase/ssr | No especificado | ^0.10.3 | `package.json` | Implementado |
| TypeScript | No especificado | 5.7.3 | `package.json` | Implementado |
| Playwright | No especificado | 1.51.1 | `package.json` | Implementado |
| Culqi | No paquete npm | API HTTP directa | `lib/payments/culqi-client.ts:3` | Implementado externo |

## 15. Pruebas y evidencias

Pruebas reales:

| Tipo | Archivo | Alcance | Estado |
|---|---|---|---|
| Smoke Playwright | `tests/smoke/smoke.spec.ts` | 13 pruebas: health, home, menu, producto, carrito, redirect shop, login UI, validacion signup, reset UI, OpenAPI, checkout sin sesion, admin API bloquea | Implementado |
| Mock Supabase | `tests/smoke/mock-supabase-server.mjs` | Simula endpoints Supabase para CI/smoke | Implementado |
| Carga k6 | `tests/load/carga-rico-piura.js` | Home y menu contra URL Vercel fija; thresholds p95<3000, error<1% | Implementado como script, no se encontro reporte |
| CI | `.github/workflows/ci.yml` | Typecheck, build, Docker runtime, smoke tests | Implementado |

Coberturas no encontradas:

- Pruebas unitarias Python/FastAPI: no encontradas.
- Pruebas de integracion RabbitMQ/Redis/PostgreSQL: no encontradas.
- Pruebas de concurrencia/doble reserva: no encontradas.
- Pruebas de idempotencia Notification Service: no encontradas.
- Pruebas 409 de booking: no encontradas.
- Colecciones Postman: no encontradas.
- Reportes OWASP ZAP: no encontrados.

Afirmacion ZAP `"0 alertas High, 0 Medium, 0 Low, 2 Informational, 0 falsos positivos"`:

- Estado: no verificable.
- Archivo que sustenta resultado: no encontrado.
- Fecha, URL y alcance: no encontrados.
- No debe darse por valida con este repositorio.

## 16. Informacion para diagramas

### 1. Diagrama conceptual SOA

No debe dibujarse como SOA MiPoint en este repositorio. Diagrama correcto del estado actual:

- Usuario web -> Next.js app: HTTP/HTTPS segun entorno externo.
- Next.js app -> Supabase externo: HTTPS/PostgREST/Auth/RPC.
- Next.js app -> Resend: HTTPS API.
- Next.js app -> Culqi: HTTPS API.
- Browser -> Google Maps JS / Culqi JS / Turnstile segun variables publicas.
- No conectar Kong, RabbitMQ, Redis, PostgreSQL local, Prometheus, Grafana ni microservicios.

### 2. Diagrama logico de contenedores Docker

- Host Docker -> contenedor `web` puerto host `3000` a interno `3000`.
- `web` -> Supabase externo por HTTPS.
- `web` -> Resend/Culqi externos por HTTPS.
- No contenedores de base de datos ni broker.

### 3. Diagrama fisico del despliegue

- Repositorio indica despliegue actual Vercel/v0 en README y docs Docker.
- Docker es alternativa local/reproducible.
- HTTPS/TLS no esta configurado en Docker; si existe, lo gestiona Vercel/proxy externo no definido aqui.

### 4. Diagrama fisico de bases de datos

- Supabase externo contiene tablas usadas por la app.
- Esquema local completo no disponible.
- No dibujar bases `customers_db`, `catalog_db`, `bookings_db`, `notifications_db`.

### 5. Diagramas entidad-relacion

Solo puede dibujarse parcial:

- `orders` -> `payments` por `payments.order_id`.
- `orders` -> `order_email_events` por `order_email_events.order_id`.
- `orders` -> `order_items` y `order_item_extras` segun funcion SQL.
- `orders.pickup_location_id` -> `pickup_locations.id`.
- `products` -> `categories`, `product_extras`, `category_extras`, `extras` segun funcion SQL.
- Faltan definiciones base exactas para constraints completas.

### 6. Flujo de registro de usuario

- Browser signup/login -> Supabase Auth.
- Login API `POST /auth/sign-in` -> Supabase `signInWithPassword`.
- API lee `profiles.role` para redireccion admin.
- No hay JWT propio ni Redis revocation.

### 7. Flujo de catalogo de espacios

No existe. Reemplazar por flujo de menu:

- Browser -> `/menu`.
- Server Component -> `getCatalog(supabase)`.
- Supabase -> tablas `categories`, `products`, extras.

### 8. Orquestacion de reservas

No existe. Reemplazar por checkout:

- Browser checkout -> `POST /api/checkout`.
- Route valida sesion/items.
- Route llama RPC `create_checkout_order`.
- RPC inserta `orders`, `order_items`, `order_item_extras`, `payments`.
- Route llama `sendOrderEmailForEvent(order.created)`.

### 9. Flujo de notificaciones

- Cambio de pedido admin -> `PUT /api/admin/orders/{id}`.
- Actualiza `orders.status`.
- Inserta auditoria `audit_events`.
- Inserta notificacion interna `notifications`.
- Llama Resend si `ORDER_EMAILS_ENABLED=true`.
- Idempotencia por `order_email_events(order_id,event_type)`.

Aclaraciones solicitadas:

- Kong no debe conectarse a Notification Service: no existe Kong ni Notification Service.
- Redis: ningun servicio se conecta a Redis.
- RabbitMQ: ningun servicio se conecta a RabbitMQ.
- PostgreSQL local: ningun contenedor local; Supabase externo contiene datos.
- `/metrics`: no se encontro endpoint `/metrics`.
- Grafana no consulta Prometheus: ambos no existen.
- Booking no se conecta directamente a Catalog: no existen.
- Customer -> Booking: no existe.
- Catalog -> Booking: no existe.
- Notification consume `user.registered`/`booking.*`/`space.*`: no existe consumer.

## 17. Matriz maestra de verificacion

| ID | Seccion de la ficha | Afirmacion de la ficha | Resultado de la verificacion | Estado | Evidencia exacta | Correccion propuesta |
|---|---|---|---|---|---|---|
| M-001 | Documento | Existe `MiPoint_Especificacion_Tecnica.docx` | No existe en workspace | NO VERIFICABLE | Busqueda `*.docx` sin resultados | Adjuntar el DOCX correcto |
| M-002 | Objetivo | Sistema MiPoint de reservas de espacios | Repo implementa restaurante e-commerce El Rico Piura | INCORRECTO | `README.md`, `app/api/health/route.ts:12` | Cambiar repo o ficha |
| M-003 | Arquitectura | SOA/microservicios | Monolito Next.js + Supabase externo | INCORRECTO | `package.json`, `docker-compose.yml` | Documentar arquitectura real |
| M-004 | Customer Service | `customer-service` FastAPI | No encontrado | NO IMPLEMENTADO | Busqueda textual sin coincidencias | Eliminar o crear servicio real |
| M-005 | Catalog Service | `space-catalog-service` | No encontrado; existe catalogo de productos | NO IMPLEMENTADO | `app/menu/page.tsx:6-13` | Reemplazar por catalogo restaurante o repo correcto |
| M-006 | Booking Service | `booking-service` | No encontrado; existe checkout de pedidos | NO IMPLEMENTADO | `app/api/checkout/route.ts:23-115` | No afirmar reservas |
| M-007 | Notification Service | servicio puerto 8004 | No encontrado; emails en `lib/order-emails.ts` | INCORRECTO | `lib/order-emails.ts:347-409` | Documentar modulo interno, no microservicio |
| M-008 | Kong | Gateway 3.8 DB-less | No encontrado | NO IMPLEMENTADO | `docker-compose.yml` sin Kong | Eliminar o marcar pendiente |
| M-009 | RabbitMQ | Event bus AMQP | No encontrado | NO IMPLEMENTADO | Busqueda `rabbit`, `aio-pika` sin implementacion | No afirmar bus |
| M-010 | Redis | Locks/cache/revocacion | No encontrado | NO IMPLEMENTADO | Busqueda `redis` sin implementacion | No afirmar Redis |
| M-011 | PostgreSQL | Contenedor `postgres:16-alpine` con varias DB | No encontrado; Supabase externo | INCORRECTO | `docker-compose.yml`, `lib/supabase/config.ts:1-8` | Documentar Supabase externo |
| M-012 | Prometheus | Metrics scraping | No encontrado | NO IMPLEMENTADO | Sin `/metrics` ni config | Eliminar |
| M-013 | Grafana | Dashboard | No encontrado; hay Power BI docs | NO IMPLEMENTADO | `docs/powerbi/*` | No afirmar Grafana |
| M-014 | JWT | Emision propia | Supabase Auth gestiona sesiones | INCORRECTO | `app/auth/sign-in/route.ts:71-75` | Documentar Supabase Auth |
| M-015 | JWT revocation | Redis/jti | No existe | NO IMPLEMENTADO | Sin Redis/JTI | Eliminar |
| M-016 | Password hashing | bcrypt local | No encontrado; Supabase Auth | INFORMACION FALTANTE | `package.json` sin bcrypt | No afirmar bcrypt local |
| M-017 | Roles | Roles de usuario/admin | Rol `administrador` verificado en `profiles` | CORRECTO CON ACLARACION | `lib/admin-auth.ts:15-22` | Especificar valor real |
| M-018 | Rate limiting | Kong/Redis/distribuido | Solo login Map en memoria | PARCIALMENTE CORRECTO | `app/auth/sign-in/route.ts:6-13` | Aclarar limitacion |
| M-019 | DB per service | `customers_db`, `catalog_db`, `bookings_db`, `notifications_db` | No existe | INCORRECTO | Sin Compose/migraciones | No afirmar |
| M-020 | Tabla `spaces` | Espacios | No existe | NO IMPLEMENTADO | Sin coincidencias | Eliminar |
| M-021 | Tabla `bookings` | Reservas | No existe | NO IMPLEMENTADO | Sin coincidencias | Eliminar |
| M-022 | Tabla `notification_logs` | Logs notificaciones | No existe; existe `order_email_events` | INCORRECTO | `supabase/migrations/202606190001_create_order_email_events.sql:1` | Cambiar tabla real |
| M-023 | Doble reserva | Redis lock + constraints | No implementado | NO IMPLEMENTADO | Sin Redis/bookings | No afirmar |
| M-024 | Eventos `user.*` | AMQP user events | No encontrados | NO IMPLEMENTADO | Busqueda sin coincidencias | Eliminar |
| M-025 | Eventos `space.*` | AMQP space events | No encontrados | NO IMPLEMENTADO | Busqueda sin coincidencias | Eliminar |
| M-026 | Eventos `booking.*` | AMQP booking events | No encontrados | NO IMPLEMENTADO | Busqueda sin coincidencias | Eliminar |
| M-027 | Payment events | AMQP payment events | No AMQP; auditoria local | PARCIALMENTE CORRECTO si habla de pagos | `app/api/payments/culqi/charge/route.ts:87-91` | Documentar pago Culqi directo |
| M-028 | OpenAPI | OpenAPI 3.1 | Real `3.0.3` | DESACTUALIZADO | `app/api-docs/openapi.ts:557` | Cambiar version |
| M-029 | Swagger | UI habilitado | Si, para app El Rico Piura | CORRECTO CON ACLARACION | `app/api-docs/swagger-doc.tsx:57` | Mantener con rutas reales |
| M-030 | Postman | Coleccion Postman | No encontrada | NO VERIFICABLE | `rg --files` sin coleccion | No afirmar |
| M-031 | OWASP ZAP | 0 High/Medium/Low, 2 Info | No hay reporte | NO VERIFICABLE | Busqueda ZAP sin resultados | Adjuntar evidencia |
| M-032 | Version Resend | 2.5.1 | `^6.14.0` | DESACTUALIZADO | `package.json` | Actualizar |
| M-033 | Twilio | 9.4.4 | No encontrado | NO IMPLEMENTADO | `package.json` sin Twilio | Eliminar |
| M-034 | Docker red | `soa-bus_default` | No declarada | INCORRECTO | `docker-compose.yml` | Usar red default generada |
| M-035 | Volumenes | Persistencia postgres/rabbit/redis | No volumenes | INCORRECTO | `docker-compose.yml` | Eliminar |
| M-036 | HTTP/HTTPS | TLS local | No TLS local; HTTPS externo no verificado | INFORMACION FALTANTE | `docker-compose.yml`, docs Docker | Separar local/external |
| M-037 | Notification `/metrics` | Metrics service | No encontrado | NO IMPLEMENTADO | Sin `/metrics` | Eliminar |
| M-038 | Functional REQ.01 | Registro y JWT | Registro/login Supabase; no JWT propio | PARCIALMENTE CORRECTO | `app/sign-up/page.tsx`, `app/auth/sign-in/route.ts` | Reescribir |
| M-039 | Functional REQ.02 | Espacios | No; productos/menu | INCORRECTO | `app/menu/page.tsx` | Reescribir |
| M-040 | Functional REQ.03 | Reservas | No; pedidos | INCORRECTO | `app/api/checkout/route.ts` | Reescribir |
| M-041 | Functional REQ.04 | Notification event service | Parcial por emails internos sin bus | PARCIALMENTE CORRECTO | `lib/order-emails.ts`, `order_email_events` | Reescribir |

## 18. Hallazgos priorizados

### Criticos

1. Arquitectura documentada MiPoint/SOA no coincide con el repositorio real.  
   Riesgo: ficha describe otro sistema.  
   Evidencia: `package.json`, `docker-compose.yml`, ausencia de MiPoint.  
   Texto sugerido: "El repositorio actual implementa El Rico Piura como aplicacion Next.js monolitica con Supabase externo."

2. No existe el documento `MiPoint_Especificacion_Tecnica.docx`.  
   Riesgo: no se puede contrastar afirmaciones literales ni secciones reales.  
   Evidencia: busqueda recursiva `*.docx` sin resultados.  
   Texto sugerido: "Auditoria pendiente hasta adjuntar la ficha tecnica."

3. Microservicios FastAPI declarados no existen.  
   Riesgo: diagramas, puertos, APIs y responsabilidades serian falsos.  
   Evidencia: sin `customer-service`, `space-catalog-service`, `booking-service`, `notification-service`.  
   Texto sugerido: "No hay microservicios; las APIs son Next.js Route Handlers."

4. Kong/RabbitMQ/Redis/PostgreSQL local no existen en Docker.  
   Riesgo: despliegue y seguridad documentados no son reproducibles.  
   Evidencia: `docker-compose.yml` solo define `web`.  
   Texto sugerido: "Docker levanta un unico contenedor web; dependencias son externas."

5. Seguridad JWT propia y revocacion Redis no existen.  
   Riesgo: controles de seguridad falsamente atribuidos.  
   Evidencia: `app/auth/sign-in/route.ts:71-75`, sin Redis/JWT propio.  
   Texto sugerido: "Autenticacion delegada a Supabase Auth."

### Altos

6. OpenAPI real es 3.0.3, no 3.1.  
   Evidencia: `app/api-docs/openapi.ts:557`.  
   Sugerencia: actualizar version documentada.

7. Notification Service no existe como API publica ni consumer AMQP.  
   Evidencia: `lib/order-emails.ts`, sin servicio 8004.  
   Sugerencia: documentar modulo interno de emails.

8. No hay implementacion de doble reserva ni locks Redis.  
   Evidencia: sin booking/availability/redis.  
   Sugerencia: no afirmar prevencion de dobles reservas.

9. Versiones Python/FastAPI no aplican.  
   Evidencia: sin `requirements.txt`, `pyproject.toml`; `package.json` Node/Next.  
   Sugerencia: reemplazar tabla de tecnologias por versiones Node/Next/Supabase.

10. No hay reporte OWASP ZAP.  
   Evidencia: busqueda ZAP sin resultados.  
   Sugerencia: adjuntar reporte antes de afirmar alertas.

### Medios

- El esquema base de Supabase no esta completo en migraciones locales.
- Rate limiting login es en memoria, no distribuido.
- `.env.local` existe localmente; no esta rastreado, pero debe cuidarse.
- Hay documentacion de observabilidad, pero cobertura inicial limitada a pocas rutas.
- Carga k6 existe como script, no como reporte versionado.

### Bajos

- Nombre `package.json` es `my-project`, no El Rico Piura ni MiPoint.
- Algunas cadenas muestran caracteres mal codificados en salidas de consola, probablemente por encoding.
- `styles/globals.css` parece legado segun `AGENTS.md`; `app/globals.css` es el activo.

## 19. Informacion que falta incorporar a la ficha

Si la ficha correcta fuera de este repositorio, debe incorporar:

- Arquitectura real Next.js + Supabase externo.
- Docker real de un solo contenedor `web`.
- Puertos reales: host `3000`, interno `3000`.
- Dependencias externas: Supabase, Resend, Culqi, Google Maps, Cloudflare Turnstile, Vercel/v0.
- API routes reales y OpenAPI 3.0.3.
- Estados de pedido reales: `pending`, `confirmed`, `preparing`, `in_transit`, `delivered`, `cancelled`.
- Estados de pago reales: `pending`, `processing`, `paid`, `failed` segun codigo SQL/API.
- Idempotencia real de email por `order_email_events(order_id,event_type)`.
- Limitacion: no hay broker/event bus ni microservicios.
- Limitacion: no hay schema base completo en migraciones locales.
- Limitacion: no hay evidencia OWASP ZAP.

Si la ficha MiPoint existe fuera de este workspace, debe adjuntarse el DOCX y el repositorio correcto.

## 20. Conclusion

El estado actual del workspace no permite validar una ficha tecnica MiPoint de arquitectura SOA/microservicios porque faltan tanto el documento DOCX como la implementacion MiPoint. Lo verificado es una aplicacion Next.js/Supabase para restaurante. Por rigor documental, las afirmaciones MiPoint deben marcarse como no verificadas, no encontradas o incorrectas en este repositorio, salvo que se proporcione el repositorio y la ficha tecnica correctos.

## 21. Anexo de rutas y archivos revisados

Archivos revisados o inventariados:

- `README.md`
- `AGENTS.md`
- `package.json`
- `pnpm-lock.yaml`
- `Dockerfile`
- `docker-compose.yml`
- `.dockerignore`
- `.env.example`
- `.env.docker.example`
- `.github/workflows/ci.yml`
- `app/api/health/route.ts`
- `app/api/checkout/route.ts`
- `app/auth/sign-in/route.ts`
- `app/auth/session/route.ts`
- `app/auth/callback/route.ts`
- `app/api/payments/culqi/charge/route.ts`
- `app/api/webhooks/culqi/route.ts`
- `app/api/admin/products/route.ts`
- `app/api/admin/products/[id]/route.ts`
- `app/api/admin/categories/route.ts`
- `app/api/admin/categories/[id]/route.ts`
- `app/api/admin/orders/[id]/route.ts`
- `app/api/admin/extras/route.ts`
- `app/api/admin/extras/[id]/route.ts`
- `app/api/admin/discounts/route.ts`
- `app/api/admin/discounts/[id]/route.ts`
- `app/api/admin/product-extras/route.ts`
- `app/api/admin/extra-assignments/route.ts`
- `app/api-docs/openapi.ts`
- `app/api-docs/swagger-doc.tsx`
- `lib/admin-auth.ts`
- `lib/security.ts`
- `lib/supabase/config.ts`
- `lib/supabase/server.ts`
- `lib/supabase/client.ts`
- `lib/supabase/admin.ts`
- `lib/order-emails.ts`
- `lib/order-events.ts`
- `lib/payments/culqi-config.ts`
- `lib/payments/culqi-client.ts`
- `lib/v2/admin.ts`
- `lib/v2/catalog.ts`
- `lib/v2/orders.ts`
- `supabase/migrations/202606190001_create_order_email_events.sql`
- `supabase/migrations/202606190002_harden_auth_and_email_events.sql`
- `supabase/migrations/202606190003_fix_checkout_repeated_product_extras.sql`
- `supabase/migrations/202606200001_add_address_geo_columns.sql`
- `supabase/migrations/202606200002_add_pickup_locations.sql`
- `supabase/migrations/202606200003_add_culqi_payment_fields.sql`
- `docs/docker/README.md`
- `docs/ci/README.md`
- `docs/tests/README.md`
- `docs/observability/README.md`
- `docs/monitoring/README.md`
- `docs/monitoring/diccionario_datos.md`
- `docs/monitoring/incidentes_simulados.csv`
- `tests/smoke/smoke.spec.ts`
- `tests/smoke/mock-supabase-server.mjs`
- `tests/smoke/fixtures/catalog.ts`
- `tests/load/carga-rico-piura.js`

Archivos no analizados y motivo:

- `MiPoint_Especificacion_Tecnica.docx`: no encontrado.
- `.env.local`: existe localmente, no esta rastreado por git; no se leyo para evitar exponer secretos.
- `node_modules/`, `.next/`, `playwright-report/`, `test-results/`, `.pnpm-store/`: artefactos/dependencias generadas, no fuente primaria.
- Archivos Power BI profundos en `docs/powerbi/**`: inventariados, no relevantes para MiPoint SOA.
