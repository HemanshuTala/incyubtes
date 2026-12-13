export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Stagecraft — Event Ticket Booking API',
    version: '1.0.0',
    description:
      'Transactional Event Ticket Booking System REST API built with Express, TypeScript, Prisma ORM, and PostgreSQL.',
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Not enough seats available' },
          code: { type: 'string', example: 'INSUFFICIENT_SEATS' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Priya Sharma' },
          email: { type: 'string', format: 'email', example: 'priya@example.com' },
          role: { type: 'string', enum: ['USER', 'ADMIN'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          eventCode: { type: 'string', example: 'CON-NOCTURNE-2026' },
          name: { type: 'string', example: 'Nocturne Symphony Under the Dome' },
          description: { type: 'string' },
          venue: { type: 'string', example: 'Grand Rotunda Hall, Mumbai' },
          imageUrl: { type: 'string', nullable: true },
          category: {
            type: 'string',
            enum: ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'],
          },
          startAt: { type: 'string', format: 'date-time' },
          endAt: { type: 'string', format: 'date-time', nullable: true },
          ticketPrice: { type: 'string', example: '2499.00' },
          totalSeats: { type: 'integer', example: 400 },
          availableSeats: { type: 'integer', example: 142 },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          eventId: { type: 'string', format: 'uuid' },
          tickets: { type: 'integer', example: 2 },
          unitPriceAtBooking: { type: 'string', example: '2499.00' },
          totalPrice: { type: 'string', example: '4998.00' },
          status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          bookedAt: { type: 'string', format: 'date-time' },
          cancelledAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: { '200': { description: 'Service is healthy' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new USER account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Priya Sharma' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account registered' },
          '400': { description: 'Validation error' },
          '409': { description: 'Email already exists' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate and obtain JWT + HTTP-only cookie',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Authentication'],
        summary: 'Clear authentication cookie',
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          '200': { description: 'Authenticated user' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary: 'List upcoming events ordered by startAt',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          { name: 'includePast', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: { '200': { description: 'Paginated upcoming events' } },
      },
      post: {
        tags: ['Events (Admin)'],
        summary: 'Create a new event (ADMIN only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          '201': { description: 'Event created' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Forbidden' },
          '409': { description: 'Duplicate eventCode' },
        },
      },
    },
    '/api/events/search': {
      get: {
        tags: ['Events'],
        summary: 'Search and filter events with pagination and sorting',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'venue', in: 'query', schema: { type: 'string' } },
          {
            name: 'category',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'],
            },
          },
          { name: 'startDate', in: 'query', schema: { type: 'string' } },
          { name: 'endDate', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          {
            name: 'sortBy',
            in: 'query',
            schema: { type: 'string', enum: ['startAt', 'ticketPrice', 'name', 'availableSeats'] },
          },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: { '200': { description: 'Filtered events' } },
      },
    },
    '/api/events/{id}': {
      get: {
        tags: ['Events'],
        summary: 'Get event details by UUID',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Event details' }, '404': { description: 'Not found' } },
      },
      put: {
        tags: ['Events (Admin)'],
        summary: 'Update event details (ADMIN only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Updated event' } },
      },
      delete: {
        tags: ['Events (Admin)'],
        summary: 'Soft-delete an event preserving booking history (ADMIN only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Event archived/soft-deleted' } },
      },
    },
    '/api/events/{id}/add-seats': {
      post: {
        tags: ['Events (Admin)'],
        summary: 'Atomically add seats to totalSeats and availableSeats (ADMIN only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['seats'],
                properties: { seats: { type: 'integer', minimum: 1 } },
              },
            },
          },
        },
        responses: { '200': { description: 'Seats added' } },
      },
    },
    '/api/events/{id}/book': {
      post: {
        tags: ['Bookings'],
        summary: 'Transactionally book 1 or more tickets for an upcoming event',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tickets'],
                properties: { tickets: { type: 'integer', minimum: 1 } },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Booking confirmed' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Event not found' },
          '409': { description: 'Insufficient seats or event already started' },
        },
      },
    },
    '/api/bookings/me': {
      get: {
        tags: ['Bookings'],
        summary: 'Get authenticated user booking history',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'User bookings' } },
      },
    },
    '/api/bookings/{id}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Transactionally cancel a confirmed booking and restore seats',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': { description: 'Booking cancelled and seats restored' },
          '403': { description: 'Booking belongs to another user' },
          '404': { description: 'Booking not found' },
          '409': { description: 'Already cancelled or event already started' },
        },
      },
    },
  },
} as const;
