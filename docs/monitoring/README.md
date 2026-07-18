# Monitoreo de incidentes

Esta carpeta contiene una fuente de datos simulada para construir un dashboard de monitoreo y gestión de incidentes en Power BI para el proyecto El Rico Piura.

Los datos son simulados y de uso académico. No representan incidentes históricos reales del restaurante, del sistema en producción ni de usuarios reales.

## Archivos

| Archivo | Descripción |
|---|---|
| `incidentes_simulados.csv` | Dataset principal con 30 tickets simulados entre abril y julio de 2026. |
| `diccionario_datos.md` | Diccionario de campos, valores permitidos y reglas de prioridad, estado, urgencia, impacto y SLA. |
| `README.md` | Guía de uso de esta carpeta y conexión del CSV con Power BI. |

## Formato del CSV

- Delimitador: punto y coma (`;`).
- Codificación: UTF-8.
- Fechas: formato ISO `YYYY-MM-DD`.
- Horas: formato `HH:mm`.
- Registros: todos tienen `tipo_registro = Simulado`.

## Conectar el CSV con Power BI

1. Abrir Power BI Desktop.
2. Seleccionar **Obtener datos**.
3. Elegir **Texto/CSV**.
4. Seleccionar `docs/monitoring/incidentes_simulados.csv`.
5. Confirmar que el origen se lea con codificación UTF-8.
6. Verificar que el delimitador detectado sea punto y coma (`;`).
7. Cargar o transformar los datos en Power Query.
8. En Power Query, revisar los tipos de datos:
   - `fecha` y `fecha_cierre` como fecha.
   - `hora` y `hora_cierre` como hora.
   - `tiempo_resolucion_horas` como número decimal.
   - `sla_objetivo_horas` como número entero.
9. Crear las visualizaciones necesarias para volumen mensual, SLA, prioridad, estado, categoría, responsable y canal de reporte.

## Actualizar datos y refrescar Power BI

1. Editar `incidentes_simulados.csv` respetando el mismo encabezado, delimitador y codificación.
2. Mantener `ID_ticket` sin duplicados.
3. Validar que las prioridades correspondan con sus SLA:
   - `P1`: 2 horas.
   - `P2`: 8 horas.
   - `P3`: 24 horas.
   - `P4`: 48 horas.
4. Para tickets abiertos o en curso, dejar vacíos los campos de cierre y tiempo, usar `cumplimiento_sla = En curso` y `solucion_aplicada = Pendiente de resolución`.
5. Guardar el CSV.
6. En Power BI Desktop, usar **Actualizar** para refrescar el modelo.
7. Revisar las visualizaciones y filtros después de la actualización.

## Advertencia

No presentar estos registros como incidentes históricos reales del restaurante. El dataset fue creado únicamente como insumo simulado para análisis académico, pruebas de dashboard y ejercicios de modelado en Power BI.
