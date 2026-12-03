export const audits = [
  { id: 'access', title: 'Contraseñas y permisos', scope: 'Identidad, política de contraseñas y control de acceso.' },
  { id: 'security', title: 'Seguridad', scope: 'Configuración, permisos de funciones y exposición de datos.' },
  { id: 'database', title: 'Base de datos', scope: 'Duplicados, inconsistencias, restricciones y datos sin validar.' },
  { id: 'logs', title: 'Logs', scope: 'Actividad, procedencia de eventos y operaciones sospechosas.' },
  { id: 'changes', title: 'Cambios', scope: 'Versiones y autoría de cambios en programas, datos y configuración.' },
  { id: 'integrity', title: 'Integridad de datos — CRUD', scope: 'Creación, lectura, actualización y borrado en un entorno aislado.' },
  { id: 'compliance', title: 'Cumplimiento — ISO/IEC 27001:2022', scope: 'Controles, aplicabilidad y evidencias del sistema de gestión.' },
  { id: 'performance', title: 'Rendimiento', scope: 'Tiempos de respuesta y cuellos de botella.' },
  { id: 'availability', title: 'Disponibilidad', scope: 'Respuesta pública de la aplicación y su endpoint de salud.' },
  { id: 'backup', title: 'Respaldo', scope: 'Copias de código, base de datos y archivos, y validación de restauración.' },
] as const

export type AuditDefinition = typeof audits[number]
export type AuditId = AuditDefinition['id']

export const availabilityCheck = {
  id: 'public-http',
  auditId: 'availability',
  title: 'Comprobar disponibilidad',
  source: 'http',
} as const

export const phase2Checks = [
  { id: 'access-controls', auditId: 'access', title: 'Ejecutar auditoría' },
  { id: 'security-controls', auditId: 'security', title: 'Actualizar auditoría' },
  { id: 'database-controls', auditId: 'database', title: 'Analizar base de datos' },
  { id: 'log-controls', auditId: 'logs', title: 'Analizar registros' },
  { id: 'change-controls', auditId: 'changes', title: 'Analizar cambios' },
  { id: 'integrity-controls', auditId: 'integrity', title: 'Analizar integridad' },
  { id: 'compliance-controls', auditId: 'compliance', title: 'Evaluar controles' },
  { id: 'performance-controls', auditId: 'performance', title: 'Medir rendimiento' },
  { id: 'backup-controls', auditId: 'backup', title: 'Verificar respaldos' },
] as const

export type Phase2Check = typeof phase2Checks[number]
export const auditSources = {
  http: 'HTTP', postgres: 'PostgreSQL', auth: 'Supabase Auth', advisor: 'Security Advisor',
  test: 'Prueba aislada', schema: 'Esquema versionado', github: 'GitHub',
  vercel: 'Vercel', supabase: 'Supabase',
} as const

export const resultLabels = {
  conforme: 'Conforme',
  'no-conforme': 'No conforme',
  parcial: 'Parcial',
  pendiente: 'Pendiente de verificación',
  'no-implementado': 'No implementado',
  'no-aplicable': 'No aplicable',
} as const

export type AuditResultStatus = keyof typeof resultLabels
