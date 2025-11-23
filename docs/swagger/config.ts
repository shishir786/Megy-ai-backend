export const swaggerConfig = {
  openapi: "3.0.0",
  info: {
    title: "DJ to Official Backend API",
    version: "1.0.0",
    description:
      "API documentation for DJ to Official backend with copyright check, authentication, and user management",
    contact: {
      name: "API Support",
      email: "shishirds786@gmail.com",
    },
  },
  servers: [
    {
      url: "http://localhost:2500",
      description: "Development server",
    },
    {
      url: "https://api.production.com",
      description: "Production server",
    },
  ],
  tags: [
    {
      name: "Auth",
      description: "Authentication endpoints",
    },
    {
      name: "Users",
      description: "User management endpoints",
    },
    {
      name: "Copyright",
      description: "Instagram copyright check endpoints",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "accessToken",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          statusCode: {
            type: "number",
            example: 400,
          },
          message: {
            type: "string",
            example: "Error message",
          },
          success: {
            type: "boolean",
            example: false,
          },
          errors: {
            type: "array",
            items: {
              type: "string",
            },
          },
        },
      },
      ApiResponse: {
        type: "object",
        properties: {
          statusCode: {
            type: "number",
            example: 200,
          },
          data: {
            type: "object",
          },
          message: {
            type: "string",
            example: "Success",
          },
          success: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },
  paths: {},
};
