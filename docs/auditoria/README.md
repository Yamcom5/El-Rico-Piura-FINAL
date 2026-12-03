# Centro de Auditoría · inicio local

La opción **Auditoría** aparece en el panel para cuentas verificadas incluidas en la lista de acceso. La sesión del panel debe pertenecer a un administrador existente para navegar dentro del panel. El Centro verifica además su propia lista de identidades para cada lectura y ejecución.

## Con Supabase local

1. Usar una instancia Supabase local de la aplicación con su esquema de negocio y las cuentas de prueba ya disponibles. Preparar un Supabase local para guardar auditorías. Puede ser la misma instancia local o una separada. Aplicar únicamente [la migración del Centro](../../supabase/migrations/202612030001_create_audit_center.sql) después de comprobar la identidad de la instancia. La fase no requiere sincronizar el historial remoto.
2. Añadir las variables a la configuración local de Next.js. Usar claves del entorno local y mantener la configuración fuera de Git.
3. Ejecutar `corepack pnpm dev`, iniciar sesión con una cuenta local autorizada y abrir [Centro de Auditoría](http://localhost:3000/admin/audit). En **Disponibilidad**, ejecutar la comprobación y abrir su historial.

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase de autenticación y datos de la aplicación. |
| `AUDIT_ALLOWED_USER_IDS` | UUID de Auth de los auditores, separados por comas. La configuración vacía o inválida deniega el acceso. |
| `AUDIT_APP_ORIGIN` | Origen exacto de Next.js, incluido el puerto, por ejemplo `http://localhost:3000`. |
| `AUDIT_EXECUTION_ENV` | Usar `local` para este entorno. La configuración `demo` reserva el uso futuro con orígenes HTTPS. |
| `AUDIT_STORAGE_URL` | Origen de la Data API del almacén de auditoría. En modo local debe ser HTTP de loopback. |
| `AUDIT_STORAGE_SERVICE_ROLE_KEY` | Credencial de servidor del almacén configurado. Nunca debe usar el prefijo `NEXT_PUBLIC_`. |
| `AUDIT_LOCAL_TARGET` | Opcional. Origen HTTP de loopback para una comprobación aislada. Si se omite, la comprobación observa el alias público fijo en modo de solo lectura. |

## Verificación automatizada aislada

El banco de pruebas utiliza un PostgreSQL sin red, Auth y API simuladas en loopback, y el catálogo smoke del proyecto. La API de almacenamiento del banco ejecuta en PostgreSQL las mismas funciones SQL llamadas por Next.js. La identidad y etiqueta del contenedor se verifican antes de cada operación.

```powershell
docker run -d --rm --network none --name elrico-audit-phase1-db --label elrico.audit.phase1=isolated -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:15432'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'local-audit-build'
node node_modules/next/dist/bin/next build --webpack
node --test tests/audit/availability.test.mjs
node tests/audit/run-local.mjs
docker stop elrico-audit-phase1-db
```

Los resultados de la Fase 0 se muestran como evidencia histórica. El historial guarda únicamente ejecuciones confirmadas por el almacén y muestra el ambiente observado. Un fallo de monitoreo puntual queda registrado con su alcance.
