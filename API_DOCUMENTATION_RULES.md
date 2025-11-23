# API Documentation Rules

## ⚠️ CRITICAL RULES - MUST FOLLOW

### 1. **NO CODE MODIFICATIONS FOR DOCUMENTATION**

- **NEVER** add comments to controller files
- **NEVER** add JSDoc annotations to route files
- **NEVER** add decorators or metadata to existing code
- Documentation MUST be completely separate from source code

### 2. **Documentation Location**

- All API documentation lives in: `src/docs/`
- Swagger definitions: `src/docs/swagger/`
- OpenAPI specs: `src/docs/openapi/`

### 3. **File Structure**

```
src/docs/
├── swagger.ts              # Main Swagger config
├── swagger/
│   ├── auth.swagger.ts     # Auth endpoints
│   ├── users.swagger.ts    # User endpoints
│   ├── copyright.swagger.ts # Copyright endpoints
│   └── index.ts            # Combine all specs
└── openapi/
    └── schemas/            # Reusable schemas
```

### 4. **Documentation Format**

- Use **OpenAPI 3.0** specification
- Write documentation in **separate TypeScript files**
- Export as plain JavaScript objects
- Import and merge in main swagger.ts

### 5. **When User Says "Create API Doc"**

1. Ask for the endpoint details (method, path, body, response)
2. Create/update the relevant swagger file in `src/docs/swagger/`
3. Add the spec to the combined swagger config
4. **DO NOT** touch the original controller/route files

### 6. **Swagger UI Setup**

- Use `swagger-ui-express` package
- Serve at `/api-docs` endpoint
- Auto-reload on file changes in development

### 7. **Example Workflow**

```
User: "Create API doc for copyright check"
Agent:
  1. Create src/docs/swagger/copyright.swagger.ts
  2. Define endpoint spec (POST /api/copyright/check)
  3. Add to src/docs/swagger/index.ts
  4. Serve via swagger-ui-express
  ✅ NO changes to src/copyright/copyright.controller.ts
```

## 📝 Template for New API Docs

```typescript
// src/docs/swagger/module.swagger.ts
export const moduleSwagger = {
  "/api/module/endpoint": {
    post: {
      tags: ["Module"],
      summary: "Brief description",
      description: "Detailed description",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                field: { type: "string", example: "value" },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Success",
          content: {
            "application/json": {
              schema: {
                /* response schema */
              },
            },
          },
        },
        400: { description: "Bad Request" },
        500: { description: "Server Error" },
      },
    },
  },
};
```

## ✅ Remember

- Documentation = Separate files only
- No code pollution
- Easy to maintain
- User requests documentation → Create/update swagger files
