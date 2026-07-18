# Diccionario de datos: incidentes simulados

Fuente simulada para análisis académico en Power BI. El archivo principal es `incidentes_simulados.csv`, codificado en UTF-8 y separado por punto y coma.

| Nombre del campo | Descripción | Tipo de dato | Valores permitidos | Obligatorio o condicional | Ejemplo |
|---|---|---|---|---|---|
| ID_ticket | Identificador único del incidente simulado. | Texto | Formato recomendado `INC-SIM-AAAA-NNN` | Obligatorio | `INC-SIM-2026-001` |
| descripcion | Resumen breve del incidente reportado. | Texto | Texto libre, sin repetir descripciones idénticas | Obligatorio | `Código de recuperación de contraseña no recibido por usuarios con correo Gmail` |
| fecha | Fecha de apertura del incidente. | Fecha | Entre `2026-04-01` y `2026-07-31` | Obligatorio | `2026-06-04` |
| hora | Hora de apertura del incidente. | Hora | Formato `HH:mm` | Obligatorio | `06:50` |
| urgencia | Nivel de atención temporal requerido. | Texto | `Crítica`, `Alta`, `Media`, `Baja` | Obligatorio | `Alta` |
| canal_reporte | Medio por el cual se reportó el incidente. | Texto | `Formulario`, `Correo electrónico`, `WhatsApp`, `Llamada`, `Reunión del equipo`, `Prueba técnica`, `Monitoreo`, `Usuario del sistema` | Obligatorio | `Monitoreo` |
| prioridad | Severidad operativa usada para definir SLA. | Texto | `P1`, `P2`, `P3`, `P4` | Obligatorio | `P2` |
| categoria | Área funcional o técnica afectada. | Texto | `Autenticación`, `Catálogo`, `Carrito`, `Checkout`, `Pedidos`, `Pagos`, `Notificaciones`, `Base de datos`, `Rendimiento`, `Seguridad`, `Administración`, `Despliegue`, `Interfaz` | Obligatorio | `Checkout` |
| asignado_a | Integrante responsable del ticket. | Texto | `Luis Carreño`, `Marko Cayo`, `Lautaro Ramos`, `Said Carcasi`, `Frank Paraguay` | Obligatorio | `Said Carcasi` |
| estado | Estado operativo del incidente. | Texto | `Abierto`, `Asignado`, `En proceso`, `En espera`, `Resuelto`, `Cerrado` | Obligatorio | `Cerrado` |
| tipo_registro | Indica si el registro es real o simulado. | Texto | `Simulado` | Obligatorio | `Simulado` |
| impacto | Alcance del efecto en usuarios, operación o seguridad. | Texto | `Crítico`, `Alto`, `Medio`, `Bajo` | Obligatorio | `Alto` |
| fecha_cierre | Fecha en que se resolvió o cerró el incidente. | Fecha | Fecha posterior o igual a `fecha`; vacía si sigue en curso | Condicional para `Resuelto` o `Cerrado` | `2026-06-29` |
| hora_cierre | Hora en que se resolvió o cerró el incidente. | Hora | Formato `HH:mm`; vacía si sigue en curso | Condicional para `Resuelto` o `Cerrado` | `18:10` |
| tiempo_resolucion_horas | Diferencia en horas entre apertura y cierre. | Número decimal | Mayor que `0`; vacío si sigue en curso | Condicional para `Resuelto` o `Cerrado` | `7` |
| sla_objetivo_horas | Tiempo máximo objetivo de resolución según prioridad. | Número entero | `2`, `8`, `24`, `48` | Obligatorio | `8` |
| cumplimiento_sla | Resultado del cumplimiento del SLA. | Texto | `Cumple`, `No cumple`, `En curso` | Obligatorio | `Cumple` |
| solucion_aplicada | Acción concreta aplicada para resolver el incidente. | Texto | Texto libre; `Pendiente de resolución` si sigue en curso | Obligatorio | `Se corrigió la interfaz TypeScript del pedido y se repitió la validación CI` |
| evidencia | Referencia simulada de prueba, log, captura o auditoría. | Texto | Texto libre coherente con evidencia simulada | Obligatorio | `Ejecución GitHub Actions` |

## Reglas de prioridad y SLA

| Prioridad | SLA objetivo | Criterio de uso |
|---|---:|---|
| P1 | 2 horas | Incidente crítico que afecta pagos, seguridad, acceso administrativo o continuidad operativa. |
| P2 | 8 horas | Incidente alto que afecta flujos relevantes como checkout, despliegue, base de datos o pedidos. |
| P3 | 24 horas | Incidente medio que afecta experiencia de usuario, administración o funcionalidades específicas. |
| P4 | 48 horas | Incidente bajo o de alcance limitado que puede planificarse sin bloquear la operación principal. |

## Reglas de estado

| Estado | Regla |
|---|---|
| Abierto | Ticket registrado sin cierre. Los campos de cierre quedan vacíos. |
| Asignado | Ticket asignado a un responsable, sin cierre. |
| En proceso | Ticket en atención activa, sin cierre. |
| En espera | Ticket bloqueado por validación, dependencia externa o confirmación, sin cierre. |
| Resuelto | Ticket con solución aplicada y tiempo de resolución calculado. |
| Cerrado | Ticket resuelto y validado; debe tener fecha y hora de cierre. |

## Reglas de urgencia, impacto y cumplimiento

- La urgencia describe la rapidez requerida: `Crítica`, `Alta`, `Media` o `Baja`.
- El impacto describe el alcance del efecto: `Crítico`, `Alto`, `Medio` o `Bajo`.
- Para tickets `Resuelto` o `Cerrado`, `fecha_cierre` y `hora_cierre` deben ser posteriores a la apertura, y `tiempo_resolucion_horas` debe coincidir con esa diferencia.
- Para tickets en curso (`Abierto`, `Asignado`, `En proceso`, `En espera`), los campos de cierre y tiempo deben quedar vacíos, `cumplimiento_sla` debe ser `En curso` y `solucion_aplicada` debe ser `Pendiente de resolución`.
- `cumplimiento_sla` es `Cumple` cuando `tiempo_resolucion_horas` es menor o igual que `sla_objetivo_horas`; en caso contrario es `No cumple`.
