# Fase 2 · Auditorías y demostración local

Las fichas de Contraseñas y permisos, Seguridad y Base de datos usan el historial y la autorización independiente del Centro. La línea base de Fase 0 sigue separada. Los resultados de la demo se marcan como sintéticos y proceden de consultas reales a sus datos de prueba. Cuando una fuente falla, la ficha conserva por separado su última evidencia válida, con su fecha original.

## Acceso de demostración en Windows

1. Desde la carpeta original del proyecto, inicia `node tests/audit/demo.mjs` en tu sesión de Windows y mantén esa terminal abierta. Usa la compilación local de la carpeta original; el script no crea otra copia de la aplicación. Requiere acceso al contenedor aislado ya existente `elrico-audit-phase1-db`.
2. Abre [el Centro de Auditoría local](http://127.0.0.1:15431/admin/audit).
3. Usa el correo `propietario.auditoria@example.invalid`.
4. En la raíz del proyecto, ejecuta `node tests/audit/demo-owner.mjs --copy-password` desde tu sesión de Windows. Pega la contraseña en el formulario local. El archivo ignorado `test-results/audit-demo/owner.dpapi` está cifrado para esa cuenta de Windows. El comando usa el portapapeles y evita imprimir la contraseña.
5. En **Auditoría**, abre cualquiera de las diez fichas. Las tres de esta fase tienen botón de ejecución e historial. La configuración local apunta a los servicios simulados, con un almacén PostgreSQL sin red y bases separadas para observación y resultados.

Para autorizar una cuenta en un futuro despliegue, un administrador deberá crear o seleccionar la cuenta en el Auth del entorno correspondiente y asignarle el acceso administrativo existente. Registrar su **UUID de Auth** en `AUDIT_ALLOWED_USER_IDS` del servidor de ese entorno. El UUID local, el correo sintético y la contraseña de demostración se reservan para aislamiento.

## Configuración y cobertura

| Variable | Uso |
|---|---|
| `AUDIT_OBSERVED_QUERY_URL`, `AUDIT_OBSERVED_QUERY_TOKEN` | Pasarela de lectura que acepta solo huellas SHA-256 de consultas predefinidas y sus parámetros. Loopback en local y HTTPS autenticado en un futuro entorno remoto. |
| `AUDIT_OBSERVED_ENVIRONMENT` | `aislado` para la demo. `produccion` requiere `AUDIT_EXECUTION_ENV=demo` y una fuente remota aprobada. |
| `AUDIT_OBSERVED_VISIBILITY` | `complete` solo cuando pueda acreditarse la visibilidad completa. En otros casos la interfaz identifica conteos visibles o cobertura pendiente. |
| `AUDIT_ALLOW_FULL_SCAN` | `true` habilita el análisis completo solo con visibilidad declarada completa y límites de ejecución activos. El modo predeterminado identifica la ventana de 30 días UTC en las reglas sobre pedidos. |
| `AUDIT_SECURITY_HTTP_ORIGIN` | Origen exacto de la demo o alias público autorizado para leer cabeceras. |
| `AUDIT_SUPABASE_READ_TOKEN` | Un único token del proyecto original con permisos de solo lectura para base de datos, Auth, Advisor, logs y respaldos. La aplicación proyecta únicamente los campos de Auth evaluados y no muestra secretos. |
| `AUDIT_ISOLATED_ACCESS_EVIDENCE_URL`, `AUDIT_ISOLATED_ACCESS_EVIDENCE_TOKEN` | Evidencia de pruebas de acceso ejecutadas en aislamiento y credencial opcional. Sin un artefacto válido el control queda pendiente. |
| `AUDIT_SUPABASE_PROJECT_REF` | Referencia exacta `wlsgdsadtgmxcqkomyuv`; las consultas de Management se limitan a este proyecto. |
| `AUDIT_ALLOWED_USER_IDS`, `AUDIT_APP_ORIGIN`, `AUDIT_EXECUTION_ENV`, `AUDIT_STORAGE_URL`, `AUDIT_STORAGE_SERVICE_ROLE_KEY` | Variables de identidad y de persistencia de la Fase 1. El almacén y el observador tienen credenciales separadas. |

El mínimo de **ocho caracteres** es el criterio adoptado para ElRicoPiura en esta auditoría. Se verifica la configuración efectiva de Auth. Su presencia en una pantalla no acredita que el servidor lo aplique.

## Runtime Node.js y permisos de una integración futura

La aplicación consulta al observador mediante `fetch` en Node.js. El binario `psql` solo se usa detrás de la pasarela aislada de pruebas. Esta pasarela acepta consultas por huella, usa parámetros, aplica transacciones `READ ONLY`, limita las filas y ajusta `statement_timeout` a tres segundos. El Centro limita cada ejecución a 45 segundos de consulta y mantiene una reserva por comprobación y ambiente.

En una futura conexión nativa desde Node.js en Vercel, Supavisor en modo transacción admite una conexión por instancia con TLS y parámetros sin sentencias preparadas persistentes. Esta ruta requiere autorizar un driver y una identidad dedicada con `CONNECT`, `USAGE` de los esquemas autorizados y `SELECT` limitado a las tablas y columnas del registro de comprobaciones. La identidad no necesitará escrituras ni `BYPASSRLS`. Los resultados de una fuente con RLS se limitan a su visibilidad acreditada. La migración de esta fase modifica únicamente el almacén de auditoría. [Conexiones PostgreSQL en Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)

La validación de Auth, RLS y Data API con una pila Supabase completa sigue pendiente. Security Advisor remoto requiere una credencial de lectura autorizada. Hasta entonces, el estado de esas fuentes queda visible como **Pendiente de verificación**.
