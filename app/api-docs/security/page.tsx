import { SwaggerDoc } from '../swagger-doc'

export const metadata = {
  title: 'API Docs Seguridad | El Rico Piura',
  description: 'Swagger para pruebas de permisos de El Rico Piura.',
}

export default function SecurityApiDocsPage() {
  return (
    <SwaggerDoc
      title="Swagger Seguridad"
      description="Pruebas enfocadas en permisos: sin token, token cliente y token admin. Los endpoints reales siguen validando la sesion en backend."
      specUrl="/api-docs/security/openapi.json"
    />
  )
}
