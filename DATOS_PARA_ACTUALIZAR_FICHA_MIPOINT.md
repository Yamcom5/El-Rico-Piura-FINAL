# Datos para actualizar ficha tecnica

> Nota critica: estos datos corresponden al repositorio actualmente inspeccionado (`El-Rico-Piura-main`). No se encontro `MiPoint_Especificacion_Tecnica.docx` ni una implementacion MiPoint SOA/microservicios. Si la ficha debe seguir siendo de MiPoint, primero debe adjuntarse el repositorio correcto y el DOCX.

## Descripcion corregida de la arquitectura

El sistema implementado en este repositorio es una aplicacion web monolitica basada en Next.js App Router. La aplicacion contiene paginas de cliente, administracion, rutas API internas, documentacion OpenAPI/Swagger y logica de integracion con servicios externos.

La persistencia y autenticacion se delegan a Supabase externo. El servidor Next.js usa clientes Supabase SSR/API para consultar tablas, validar sesiones y ejecutar RPCs. El checkout crea pedidos mediante la funcion Supabase `create_checkout_order`. Los correos de ciclo de vida de pedidos se envian desde el mismo proceso Next.js mediante Resend. Los pagos online se integran con Culqi mediante llamadas HTTP desde API routes y un webhook que reconsulta el cargo en Culqi.

No hay microservicios FastAPI, Kong Gateway, RabbitMQ, Redis, PostgreSQL local, Prometheus ni Grafana definidos en este repositorio.

## Tabla corregida de componentes

| Componente real | Tipo | Funcion | Puerto | Estado | Evidencia |
|---|---|---|---|---|---|
| Next.js web app | Aplicacion monolitica | UI cliente/admin + API routes | 3000 | Implementado | `package.json`, `Dockerfile`, `docker-compose.yml` |
| Supabase externo | Backend externo | Auth, PostgREST, RPC, base de datos | HTTPS externo | Implementado externo | `lib/supabase/config.ts`, `.env.example` |
| Resend | Proveedor externo | Email de pedidos | HTTPS externo | Implementado configurable | `lib/order-emails.ts` |
| Culqi | Proveedor externo | Pagos online y consulta de cargos | HTTPS externo | Implementado | `lib/payments/culqi-client.ts`, `app/api/payments/culqi/charge/route.ts` |
| Cloudflare Turnstile | Proveedor externo | CAPTCHA opcional en auth | Script/servicio externo | Configurado opcional | `.env.example`, `components/auth/auth-captcha.tsx` |
| Google Maps | Proveedor externo | Selector de direccion opcional | Script externo | Configurado opcional | `.env.example`, `lib/v2/google-maps-loader.ts` |
| Swagger/OpenAPI | Documentacion interna | Docs de API | `/api-docs/*` | Implementado | `app/api-docs/openapi.ts`, `app/api-docs/swagger-doc.tsx` |
| Docker web | Contenedor | Ejecuta app Next.js production | 3000:3000 | Implementado | `Dockerfile`, `docker-compose.yml` |

## Tabla corregida de tecnologias y versiones

| Tecnologia | Version real | Fuente |
|---|---|---|
| Node.js | 22 | `Dockerfile`, `.github/workflows/ci.yml` |
| pnpm | 10.25.0 | `package.json`, `Dockerfile` |
| Next.js | 16.2.6 | `package.json` |
| React | ^19 | `package.json` |
| TypeScript | 5.7.3 | `package.json` |
| Supabase JS | ^2.106.0 | `package.json` |
| @supabase/ssr | ^0.10.3 | `package.json` |
| Resend SDK | ^6.14.0 | `package.json` |
| Playwright | 1.51.1 | `package.json` |
| OpenAPI | 3.0.3 | `app/api-docs/openapi.ts:557` |
| Docker base image | `node:22-bookworm-slim` | `Dockerfile` |

Tecnologias no encontradas en este repositorio:

- FastAPI 0.115.5.
- SQLAlchemy 2.0.36.
- Alembic 1.14.0.
- Pydantic 2.10.3.
- PostgreSQL 16-alpine como contenedor.
- Redis 7-alpine.
- RabbitMQ 3.13-management.
- aio-pika 9.4.3.
- Kong 3.8.
- python-jose 3.4.0.
- bcrypt 4.2.1.
- Twilio 9.4.4.
- Prometheus.
- Grafana.

## Puertos correctos

| Componente | Puerto interno | Puerto host | Evidencia |
|---|---|---|---|
| Web Next.js | 3000 | 3000 | `Dockerfile` expone `3000`; `docker-compose.yml` publica `3000:3000` |

No hay puertos reales para:

- `customer-service`.
- `space-catalog-service`.
- `booking-service`.
- `notification-service`.
- Kong.
- PostgreSQL local.
- Redis.
- RabbitMQ.
- Prometheus.
- Grafana.

## Red y volumenes correctos

- `docker-compose.yml` no declara redes personalizadas.
- La red real, si se ejecuta Compose, sera la red default generada por Docker Compose segun el nombre del proyecto/directorio.
- No se declara una red fija `soa-bus_default`.
- No hay volumenes persistentes declarados.
- No hay volumenes para PostgreSQL, Redis, RabbitMQ, Kong, Prometheus ni Grafana.

## Seguridad implementada

Autenticacion:

- Se usa Supabase Auth.
- `POST /auth/sign-in` llama `supabase.auth.signInWithPassword`.
- Las sesiones se transportan mediante cookies gestionadas por `@supabase/ssr`.

Autorizacion admin:

- `requireAdmin()` valida usuario autenticado con `supabase.auth.getUser()`.
- Luego consulta `profiles.role`.
- Solo permite `role === 'administrador'`.
- Devuelve 401 si no hay usuario y 403 si el rol no es admin.

Rate limiting:

- `POST /auth/sign-in` aplica control local en memoria con `Map`.
- Maximo 3 intentos fallidos por email+IP.
- Bloqueo de 60 segundos.
- No es distribuido ni usa Redis.

JWT:

- No hay emision JWT propia en el codigo.
- No hay `python-jose`, `jti`, issuer/audience propios ni revocacion Redis.
- Los tokens/sesiones pertenecen a Supabase Auth.

Secretos:

- `.env.example` y `.env.docker.example` contienen placeholders.
- `.env.local` existe localmente pero no esta rastreado por git.
- No deben revelarse valores reales.

Pagos:

- `CULQI_SECRET_KEY` se lee solo del servidor.
- Culqi se invoca con `Authorization: Bearer <secret>` desde backend.
- El webhook reconsulta el cargo en Culqi antes de actualizar estado.

## Bases de datos y tablas reales

Arquitectura real:

- Supabase externo, no PostgreSQL local en Docker.
- No hay patron database-per-service en el repositorio.
- No hay `customers_db`, `catalog_db`, `bookings_db` ni `notifications_db`.
- No hay SQLAlchemy ni Alembic.

Tablas usadas por codigo:

| Tabla | Uso | Definicion local |
|---|---|---|
| `profiles` | Perfil y rol de usuario | Parcial |
| `orders` | Pedidos | No completa |
| `order_items` | Items de pedido | No completa |
| `order_item_extras` | Extras comprados | No completa |
| `payments` | Pagos, metodo, estado, proveedor | Parcial |
| `products` | Catalogo | No completa |
| `categories` | Categorias | No completa |
| `extras` | Extras | No completa |
| `product_extras` | Asignacion extra-producto | No completa |
| `category_extras` | Asignacion extra-categoria | No completa |
| `addresses` | Direcciones cliente | Parcial por columnas geo |
| `pickup_locations` | Locales para recojo | Si, migracion local |
| `order_email_events` | Idempotencia de emails | Si, migracion local |
| `notifications` | Notificaciones internas | No completa |
| `audit_events` | Auditoria | No completa |

Estados de pedido reales:

- `pending`.
- `confirmed`.
- `preparing`.
- `in_transit`.
- `delivered`.
- `cancelled`.

Estados de pago observados:

- `pending`.
- `processing`.
- `paid`.
- `failed`.

Tablas MiPoint no encontradas:

- `users` local en `customers_db`.
- `spaces`.
- `availability`.
- `photos`.
- `bookings`.
- `booking_status_history`.
- `notification_logs`.

## Eventos reales

No hay eventos RabbitMQ/AMQP.

Eventos o acciones internas reales:

| Evento/accion | Mecanismo | Productor | Consumidor/efecto |
|---|---|---|---|
| `order.created` | Llamada directa a funcion | `POST /api/checkout` | `sendOrderEmailForEvent` |
| `order.status.pending` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status.confirmed` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status.preparing` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status.in_transit` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status.delivered` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status.cancelled` | Llamada directa a funcion | `PUT /api/admin/orders/{id}` | `sendOrderEmailForEvent` |
| `order.status_changed` | Insercion auditoria | `PUT /api/admin/orders/{id}` | `audit_events` |
| `payment.succeeded` | Insercion auditoria | API Culqi/webhook | `audit_events` |
| `payment.failed` | Insercion auditoria | API Culqi/webhook | `audit_events` |

Eventos MiPoint no encontrados:

- `user.registered`.
- `user.updated`.
- `user.role_updated`.
- `space.created`.
- `space.activated`.
- `space.deactivated`.
- `space.availability_updated`.
- `booking.created`.
- `booking.confirmed`.
- `booking.cancelled`.
- `payment_events` AMQP.

## Endpoints principales

| Metodo | Ruta | Funcion real | Auth |
|---|---|---|---|
| GET | `/api/health` | Healthcheck app | No |
| POST | `/auth/sign-in` | Login Supabase | Email/password |
| GET | `/auth/session` | Sesion actual | Cookie Supabase |
| GET | `/auth/callback` | Callback Supabase | Code Supabase |
| POST | `/api/checkout` | Crear pedido | Usuario Supabase |
| POST | `/api/payments/culqi/charge` | Cobrar pedido Culqi | Usuario Supabase |
| POST | `/api/webhooks/culqi` | Procesar webhook Culqi | Verificacion por reconsulta |
| GET/POST | `/api/admin/products` | Admin productos | Rol `administrador` |
| PUT/DELETE | `/api/admin/products/{id}` | Admin producto | Rol `administrador` |
| GET/POST | `/api/admin/categories` | Admin categorias | Rol `administrador` |
| PUT/DELETE | `/api/admin/categories/{id}` | Admin categoria | Rol `administrador` |
| PUT | `/api/admin/orders/{id}` | Cambiar estado pedido | Rol `administrador` |
| GET/POST | `/api/admin/extras` | Admin extras | Rol `administrador` |
| GET/POST | `/api/admin/discounts` | Admin descuentos | Rol `administrador` |
| GET | `/api-docs/openapi.json` | OpenAPI general | No |
| GET | `/api-docs/client/openapi.json` | OpenAPI cliente | No |
| GET | `/api-docs/admin/openapi.json` | OpenAPI admin | No |
| GET | `/api-docs/security/openapi.json` | OpenAPI seguridad | No |

No existen endpoints:

- `/availability/lock`.
- `/availability/release`.
- Booking create/confirm/cancel/history.
- Notification Service API publica.
- `/metrics`.

## Flujos funcionales reales

### Registro/login

1. Usuario usa UI de signup/login.
2. Supabase Auth registra/autentica.
3. `POST /auth/sign-in` valida input, aplica rate limit local y llama `signInWithPassword`.
4. El servidor consulta `profiles.role`.
5. Responde redirect a `/admin` o `/`.

### Catalogo/menu

1. Usuario entra a `/menu`.
2. Server Component crea cliente Supabase.
3. `getCatalog(supabase)` recupera categorias/productos.
4. UI permite navegar categorias, buscar y agregar al carrito.

### Checkout/pedido

1. Usuario autenticado envia `POST /api/checkout`.
2. API valida sesion, tipo de entrega, metodo de pago, direccion/local, items y cantidades.
3. API ejecuta RPC `create_checkout_order`.
4. RPC inserta pedido, items, extras y pago.
5. API invoca email `order.created`.
6. Si pago es `culqi`, responde `orderId` y `total`; si no, `orderId`.

### Pago Culqi

1. Cliente obtiene token de Culqi Checkout.
2. Cliente llama `POST /api/payments/culqi/charge`.
3. API valida sesion y pago `processing`.
4. API llama Culqi `/charges`.
5. API actualiza `payments.status` a `paid` o `failed`.
6. API registra auditoria `payment.succeeded` o `payment.failed`.

### Cambio de estado de pedido

1. Admin llama `PUT /api/admin/orders/{id}`.
2. `requireAdmin()` valida rol `administrador`.
3. API valida estado en set permitido.
4. API actualiza `orders.status`.
5. API registra auditoria.
6. Si cambia el estado, inserta notificacion interna y envia email de estado.

### Emails idempotentes

1. Codigo llama `sendOrderEmailForEvent({ orderId, eventType })`.
2. Si `ORDER_EMAILS_ENABLED` no es `true`, se omite.
3. Verifica `RESEND_API_KEY` y `RESEND_FROM_EMAIL`.
4. Registra/consulta `order_email_events`.
5. Salta duplicados por unique `(order_id,event_type)`.
6. Envia por Resend.

## Informacion para diagramas

### Diagrama conceptual

Dibujar:

- Usuario -> Next.js Web (`HTTP/HTTPS`, rutas web).
- Next.js Web -> Supabase (`HTTPS`, Auth/PostgREST/RPC).
- Next.js Web -> Resend (`HTTPS`, email API).
- Next.js Web -> Culqi (`HTTPS`, charges API).
- Browser -> Culqi JS, Google Maps JS, Turnstile si variables configuradas.

No dibujar:

- Kong.
- RabbitMQ.
- Redis.
- PostgreSQL local.
- Microservicios MiPoint.
- Prometheus/Grafana.

### Diagrama de contenedores Docker

Dibujar:

- Host Docker.
- Contenedor `web`, imagen construida desde `Dockerfile`, puerto `3000:3000`.
- Flechas salientes del contenedor a servicios externos por HTTPS.

No dibujar:

- Volumenes persistentes.
- Red `soa-bus_default`.
- Contenedores DB/broker/gateway.

### Diagrama fisico de despliegue

Dibujar:

- Variante Vercel/v0 como despliegue documentado en README/docs.
- Variante Docker local con un solo contenedor.
- TLS solo en capa externa si se confirma Vercel/proxy; no en Docker Compose.

### Diagrama fisico de bases de datos

Dibujar:

- Supabase externo.
- Tablas conocidas: `profiles`, `orders`, `payments`, `products`, `categories`, `extras`, `addresses`, `pickup_locations`, `order_email_events`, `notifications`, `audit_events`.

Nota:

- Marcar esquema base como incompleto si solo se usa el repositorio.

### ERD

Relaciones con evidencia parcial:

- `orders.id` -> `payments.order_id`.
- `orders.id` -> `order_email_events.order_id`.
- `orders.pickup_location_id` -> `pickup_locations.id`.
- `products.id` -> `product_extras.product_id`.
- `extras.id` -> `product_extras.extra_id`.
- `categories.id` -> `category_extras.category_id`.
- `extras.id` -> `category_extras.extra_id`.
- `order_items.id` -> `order_item_extras.order_item_id`.

### Flujo de registro

- UI signup/login -> Supabase Auth.
- Login API -> Supabase Auth.
- Login API -> `profiles.role`.
- Respuesta redirect.

### Flujo de catalogo

- `/menu` -> `getCatalog` -> Supabase `categories/products`.

### Flujo de checkout

- `/checkout` -> `/api/checkout` -> Supabase RPC `create_checkout_order` -> email `order.created`.

### Flujo de notificaciones

- Admin cambia pedido -> `orders.status` -> `audit_events` -> `notifications` -> `order_email_events` -> Resend.

## Datos que todavia no pueden afirmarse

- Contenido de `MiPoint_Especificacion_Tecnica.docx`, porque no esta en el repositorio.
- Que este repositorio sea MiPoint.
- Existencia de despliegue MiPoint en nube.
- Estado real de Supabase remoto.
- Esquema base completo de la base de datos.
- Resultado OWASP ZAP.
- Ejecucion reciente de pruebas, si no se adjunta salida de CI o artefactos.
- HTTPS/TLS efectivo fuera de Vercel/proxy.
- Secretos reales configurados en el entorno.

## Texto sugerido para reemplazar afirmaciones incorrectas

### Arquitectura

Texto incorrecto a reemplazar: "MiPoint implementa una arquitectura SOA con microservicios FastAPI detras de Kong, comunicados por RabbitMQ y Redis."

Texto sugerido: "El repositorio inspeccionado implementa una aplicacion Next.js App Router monolitica. Las funcionalidades de cliente, administracion y API interna se ejecutan en un unico proceso web. La autenticacion, persistencia y RPCs se delegan a Supabase externo; emails y pagos se integran con Resend y Culqi mediante APIs externas."

### Docker

Texto incorrecto a reemplazar: "Docker Compose levanta Kong, PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana y los microservicios."

Texto sugerido: "Docker Compose define un unico servicio `web`, construido desde `Dockerfile`, que expone `3000:3000`, ejecuta Next.js en modo production con `node server.js`, usa `restart: unless-stopped` y valida `/api/health` mediante healthcheck."

### Base de datos

Texto incorrecto a reemplazar: "El sistema usa database-per-service con `customers_db`, `catalog_db`, `bookings_db` y `notifications_db`."

Texto sugerido: "El sistema usa Supabase externo. El repositorio contiene migraciones parciales y funciones SQL; no contiene un esquema base completo ni bases separadas por servicio."

### Seguridad

Texto incorrecto a reemplazar: "El sistema emite JWT propios y revoca tokens por `jti` en Redis."

Texto sugerido: "El sistema delega autenticacion y sesiones a Supabase Auth. La autorizacion administrativa se realiza validando `profiles.role = 'administrador'`. El login aplica rate limiting local en memoria por email e IP."

### Eventos

Texto incorrecto a reemplazar: "RabbitMQ transporta eventos `user.*`, `space.*`, `booking.*` y `payment.*` hacia Notification Service."

Texto sugerido: "No existe RabbitMQ ni Notification Service independiente. Los emails se disparan mediante llamadas directas desde las rutas de checkout y administracion. La idempotencia de emails se apoya en `order_email_events` con indice unico `(order_id, event_type)`."

### Notification Service

Texto incorrecto a reemplazar: "Notification Service esta detras de Kong, expone API publica y usa puerto 8004."

Texto sugerido: "No existe `notification-service` como contenedor o microservicio. La funcionalidad de emails vive en `lib/order-emails.ts` y se ejecuta dentro del proceso Next.js. La unica ruta de salud encontrada es `/api/health` del servicio web."

### OpenAPI

Texto incorrecto a reemplazar: "La documentacion usa OpenAPI 3.1."

Texto sugerido: "La documentacion generada usa OpenAPI `3.0.3` y se expone mediante `/api-docs/openapi.json`, `/api-docs/client/openapi.json`, `/api-docs/admin/openapi.json` y `/api-docs/security/openapi.json`."

### Pruebas y seguridad

Texto incorrecto a reemplazar: "OWASP ZAP reporta 0 High, 0 Medium, 0 Low, 2 Informational."

Texto sugerido: "No se encontro reporte OWASP ZAP en el repositorio. Esta afirmacion requiere adjuntar el reporte, fecha, URL analizada y alcance antes de incluirse en la ficha."
