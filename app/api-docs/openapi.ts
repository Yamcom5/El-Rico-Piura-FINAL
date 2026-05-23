type DocsScope = 'admin' | 'all' | 'client' | 'security'

const errorResponse = {
  type: 'object',
  properties: {
    error: { type: 'string' },
  },
  required: ['error'],
}

const okResponse = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', example: true },
  },
  required: ['ok'],
}

const checkoutPath = {
  '/api/checkout': {
    post: {
      tags: ['Cliente - Checkout'],
      summary: 'Confirmar pedido',
      description:
        'Crea un pedido transaccional para el usuario autenticado. El precio final se calcula en el servidor/RPC.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CheckoutRequest' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Pedido creado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CheckoutResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
}

const authClientPaths = {
  '/forgot-password': {
    get: {
      tags: ['Cliente - Auth'],
      summary: 'Solicitar recuperacion de contrasena',
      description:
        'Ruta de interfaz para solicitar el correo de recuperacion. El flujo real usa Supabase Auth desde el frontend mediante resetPasswordForEmail.',
      responses: {
        '200': {
          description:
            'Formulario de recuperacion disponible. La prueba funcional se realiza desde la interfaz, no como endpoint API interno.',
        },
      },
    },
  },
  '/profile/password': {
    get: {
      tags: ['Cliente - Auth'],
      summary: 'Cambiar contrasena del usuario autenticado',
      description:
        'Ruta de interfaz para cambiar la contrasena. El flujo real usa Supabase Auth desde el frontend mediante updateUser y requiere sesion activa.',
      security: [{ bearerAuth: [] }],
      responses: {
        '200': {
          description:
            'Formulario de cambio de contrasena disponible para usuario autenticado desde la app.',
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
}

const adminPaths = {
  '/api/admin/products': {
    post: {
      tags: ['Admin - Productos'],
      summary: 'Crear producto',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ProductPayload' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Producto creado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/products/{id}': {
    put: {
      tags: ['Admin - Productos'],
      summary: 'Actualizar producto',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ProductPayload' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Producto actualizado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
    delete: {
      tags: ['Admin - Productos'],
      summary: 'Eliminar producto',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      responses: {
        '200': {
          description: 'Producto eliminado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/categories': {
    post: {
      tags: ['Admin - Categorias'],
      summary: 'Crear categoria',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CategoryPayload' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Categoria creada.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/categories/{id}': {
    put: {
      tags: ['Admin - Categorias'],
      summary: 'Actualizar categoria',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CategoryPayload' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Categoria actualizada.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
    delete: {
      tags: ['Admin - Categorias'],
      summary: 'Eliminar categoria',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      responses: {
        '200': {
          description: 'Categoria eliminada.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/orders/{id}': {
    put: {
      tags: ['Admin - Pedidos'],
      summary: 'Cambiar estado del pedido',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/OrderStatusPayload' },
          },
        },
      },
      responses: {
        '200': {
          description: 'Estado actualizado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } },
          },
        },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '404': { $ref: '#/components/responses/NotFound' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/extras': {
    post: {
      tags: ['Admin - Extras'],
      summary: 'Crear extra',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/ExtraPayload' } },
        },
      },
      responses: {
        '200': { description: 'Extra creado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/extras/{id}': {
    put: {
      tags: ['Admin - Extras'],
      summary: 'Actualizar extra',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ExtraPayload' } } },
      },
      responses: {
        '200': { description: 'Extra actualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
    delete: {
      tags: ['Admin - Extras'],
      summary: 'Eliminar extra',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      responses: {
        '200': { description: 'Extra eliminado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/discounts': {
    post: {
      tags: ['Admin - Descuentos'],
      summary: 'Crear descuento',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/DiscountPayload' } } },
      },
      responses: {
        '200': { description: 'Descuento creado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/discounts/{id}': {
    put: {
      tags: ['Admin - Descuentos'],
      summary: 'Actualizar descuento',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/DiscountPayload' } } },
      },
      responses: {
        '200': { description: 'Descuento actualizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
    delete: {
      tags: ['Admin - Descuentos'],
      summary: 'Eliminar descuento',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
      responses: {
        '200': { description: 'Descuento eliminado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/product-extras': {
    post: {
      tags: ['Admin - Productos'],
      summary: 'Asignar extra a producto',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductExtraPayload' } } },
      },
      responses: {
        '200': { description: 'Extra asignado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
    delete: {
      tags: ['Admin - Productos'],
      summary: 'Quitar extra de producto',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'productId', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } },
        { name: 'extraId', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      responses: {
        '200': { description: 'Extra quitado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
  '/api/admin/extra-assignments': {
    post: {
      tags: ['Admin - Extras'],
      summary: 'Reemplazar asignaciones de un extra',
      description: 'Actualiza en bloque las categorias y productos donde aparece un extra.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ExtraAssignmentsPayload' } } },
      },
      responses: {
        '200': { description: 'Asignaciones actualizadas.', content: { 'application/json': { schema: { $ref: '#/components/schemas/OkResponse' } } } },
        '400': { $ref: '#/components/responses/BadRequest' },
        '401': { $ref: '#/components/responses/Unauthorized' },
        '403': { $ref: '#/components/responses/Forbidden' },
        '500': { $ref: '#/components/responses/ServerError' },
      },
    },
  },
}

const securityPaths = {
  '/forgot-password': {
    get: {
      ...authClientPaths['/forgot-password'].get,
      tags: ['Seguridad - Auth'],
      summary: 'Recuperacion delegada a Supabase Auth',
      description:
        'Prueba esperada: el formulario no debe exponer contrasenas ni confirmar si un correo existe. El envio real lo gestiona Supabase Auth.',
    },
  },
  '/profile/password': {
    get: {
      ...authClientPaths['/profile/password'].get,
      tags: ['Seguridad - Auth'],
      summary: 'Cambio de contrasena requiere sesion',
      description:
        'Prueba esperada: sin sesion el usuario debe ser redirigido o bloqueado por la app; con sesion puede cambiar su propia contrasena usando Supabase Auth.',
    },
  },
  '/api/checkout': {
    post: {
      ...checkoutPath['/api/checkout'].post,
      tags: ['Seguridad - Cliente'],
      summary: 'Cliente autenticado puede confirmar pedido',
      description:
        'Prueba esperada: sin token debe responder 401; con token cliente valido puede crear pedido con datos validos.',
    },
  },
  '/api/admin/products': {
    post: {
      ...adminPaths['/api/admin/products'].post,
      tags: ['Seguridad - Admin'],
      summary: 'Solo admin puede crear producto',
      description:
        'Prueba esperada: sin token debe responder 401; con token cliente debe responder 403; con token admin puede crear producto.',
    },
  },
  '/api/admin/orders/{id}': {
    put: {
      ...adminPaths['/api/admin/orders/{id}'].put,
      tags: ['Seguridad - Admin'],
      summary: 'Solo admin puede cambiar estado de pedido',
      description:
        'Prueba esperada: sin token debe responder 401; con token cliente debe responder 403; con token admin puede actualizar estado.',
    },
  },
}

function getPaths(scope: DocsScope) {
  if (scope === 'client') {
    return {
      ...authClientPaths,
      ...checkoutPath,
    }
  }
  if (scope === 'admin') return adminPaths
  if (scope === 'security') return securityPaths

  return {
    ...authClientPaths,
    ...checkoutPath,
    ...adminPaths,
  }
}

function getTags(scope: DocsScope) {
  if (scope === 'client') {
    return [
      { name: 'Cliente - Auth', description: 'Flujos de recuperacion y cambio de contrasena.' },
      { name: 'Cliente - Checkout', description: 'Flujo de confirmacion de pedidos.' },
    ]
  }

  if (scope === 'admin') {
    return [
      { name: 'Admin - Productos', description: 'Gestion administrativa de productos.' },
      { name: 'Admin - Categorias', description: 'Gestion administrativa de categorias.' },
      { name: 'Admin - Extras', description: 'Gestion administrativa de extras.' },
      { name: 'Admin - Descuentos', description: 'Gestion administrativa de descuentos.' },
      { name: 'Admin - Pedidos', description: 'Gestion administrativa de pedidos.' },
    ]
  }

  if (scope === 'security') {
    return [
      { name: 'Seguridad - Auth', description: 'Pruebas de seguridad en flujos de contrasena.' },
      { name: 'Seguridad - Cliente', description: 'Pruebas de acceso para usuario cliente.' },
      { name: 'Seguridad - Admin', description: 'Pruebas de acceso para rutas administrativas.' },
    ]
  }

  return [
    { name: 'Cliente - Auth', description: 'Flujos de recuperacion y cambio de contrasena.' },
    { name: 'Cliente - Checkout', description: 'Flujo de confirmacion de pedidos.' },
    { name: 'Admin - Productos', description: 'Gestion administrativa de productos.' },
    { name: 'Admin - Categorias', description: 'Gestion administrativa de categorias.' },
    { name: 'Admin - Extras', description: 'Gestion administrativa de extras.' },
    { name: 'Admin - Descuentos', description: 'Gestion administrativa de descuentos.' },
    { name: 'Admin - Pedidos', description: 'Gestion administrativa de pedidos.' },
  ]
}

function getTitle(scope: DocsScope) {
  if (scope === 'client') return 'El Rico Piura API - Cliente'
  if (scope === 'admin') return 'El Rico Piura API - Admin'
  if (scope === 'security') return 'El Rico Piura API - Seguridad'
  return 'El Rico Piura API'
}

export function buildOpenApiSpec(scope: DocsScope = 'all') {
  return {
    openapi: '3.0.3',
    info: {
      title: getTitle(scope),
      version: '1.0.0',
      description:
        'Documentacion de endpoints internos para probar flujos y permisos. Los endpoints protegidos requieren token Bearer de Supabase Auth.',
    },
    servers: [
      {
        url: '/',
        description: 'Servidor actual',
      },
    ],
    tags: getTags(scope),
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Pega el access_token de Supabase Auth.',
        },
      },
      schemas: {
        ErrorResponse: errorResponse,
        OkResponse: okResponse,
        CheckoutItem: {
          type: 'object',
          properties: {
            productId: { type: 'string', format: 'uuid' },
            quantity: { type: 'integer', minimum: 1, maximum: 99 },
            optionsLabel: {
              type: 'string',
              maxLength: 250,
              example: 'Picante medio, extra cancha',
            },
          },
          required: ['productId', 'quantity'],
        },
        CheckoutRequest: {
          type: 'object',
          properties: {
            addressId: {
              type: 'string',
              format: 'uuid',
              nullable: true,
              description: 'Requerido cuando deliveryType es delivery.',
            },
            deliveryType: {
              type: 'string',
              enum: ['delivery', 'pickup'],
              example: 'delivery',
            },
            paymentMethod: {
              type: 'string',
              enum: ['cash', 'card', 'transfer'],
              example: 'cash',
            },
            notes: { type: 'string', maxLength: 500 },
            items: {
              type: 'array',
              minItems: 1,
              items: { $ref: '#/components/schemas/CheckoutItem' },
            },
          },
          required: ['deliveryType', 'paymentMethod', 'items'],
        },
        CheckoutResponse: {
          type: 'object',
          properties: {
            orderId: { type: 'string', format: 'uuid' },
          },
          required: ['orderId'],
        },
        ProductPayload: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Ceviche clasico' },
            category_id: { type: 'string', format: 'uuid' },
            price: { type: 'number', minimum: 0, example: 28.5 },
            description: { type: 'string' },
            image_url: {
              type: 'string',
              nullable: true,
              example: 'https://example.com/ceviche.jpg',
            },
            is_available: { type: 'boolean', example: true },
          },
          required: ['name', 'category_id', 'price'],
        },
        CategoryPayload: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Ceviches' },
            description: { type: 'string' },
            is_active: { type: 'boolean', example: true },
          },
          required: ['name'],
        },
        ExtraPayload: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Papa regular' },
            description: { type: 'string' },
            price: { type: 'number', minimum: 0, example: 4.9 },
            image_url: { type: 'string', nullable: true },
            is_active: { type: 'boolean', example: true },
            order_index: { type: 'integer', example: 0 },
          },
          required: ['name', 'price'],
        },
        DiscountPayload: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Promo ceviches' },
            description: { type: 'string' },
            type: { type: 'string', enum: ['percentage', 'fixed_amount'], example: 'percentage' },
            value: { type: 'number', minimum: 0, example: 15 },
            target_type: { type: 'string', enum: ['category', 'product', 'global'], example: 'category' },
            category_id: { type: 'string', format: 'uuid', nullable: true },
            product_id: { type: 'string', format: 'uuid', nullable: true },
            starts_at: { type: 'string', format: 'date', nullable: true },
            ends_at: { type: 'string', format: 'date', nullable: true },
            is_active: { type: 'boolean', example: true },
          },
          required: ['name', 'type', 'value', 'target_type'],
        },
        ProductExtraPayload: {
          type: 'object',
          properties: {
            product_id: { type: 'string', format: 'uuid' },
            extra_id: { type: 'string', format: 'uuid' },
            max_quantity: { type: 'integer', minimum: 1, maximum: 99, example: 3 },
          },
          required: ['product_id', 'extra_id', 'max_quantity'],
        },
        ExtraAssignmentItem: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            max_quantity: { type: 'integer', minimum: 1, maximum: 99, example: 3 },
          },
          required: ['id', 'max_quantity'],
        },
        ExtraAssignmentsPayload: {
          type: 'object',
          properties: {
            extra_id: { type: 'string', format: 'uuid' },
            categories: {
              type: 'array',
              items: { $ref: '#/components/schemas/ExtraAssignmentItem' },
            },
            products: {
              type: 'array',
              items: { $ref: '#/components/schemas/ExtraAssignmentItem' },
            },
          },
          required: ['extra_id'],
        },
        OrderStatusPayload: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'preparing', 'in_transit', 'delivered', 'cancelled'],
              example: 'preparing',
            },
          },
          required: ['status'],
        },
      },
      responses: {
        BadRequest: {
          description: 'Solicitud invalida.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
          },
        },
        Unauthorized: {
          description: 'Sesion requerida o token invalido.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
          },
        },
        Forbidden: {
          description: 'El usuario autenticado no tiene permisos suficientes.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
          },
        },
        NotFound: {
          description: 'Recurso no encontrado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
          },
        },
        ServerError: {
          description: 'Error interno controlado.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
          },
        },
      },
    },
    paths: getPaths(scope),
  }
}
