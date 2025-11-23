export const usersSwagger = {
  "/api/v1/users/current-user": {
    get: {
      tags: ["Users"],
      summary: "Get current user profile",
      description: "Retrieve authenticated user profile information",
      operationId: "getCurrentUserProfile",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      responses: {
        200: {
          description: "User profile retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      _id: {
                        type: "string",
                        example: "507f1f77bcf86cd799439011",
                      },
                      email: { type: "string", example: "user@example.com" },
                      fullname: { type: "string", example: "John Doe" },
                      mobile: { type: "string", example: "+1234567890" },
                      avatar: {
                        type: "string",
                        example: "http://example.com/avatar.jpg",
                      },
                      isPremiumMember: { type: "boolean", example: false },
                      role: {
                        type: "string",
                        enum: ["user", "admin"],
                        example: "user",
                      },
                      createdAt: { type: "string", format: "date-time" },
                      updatedAt: { type: "string", format: "date-time" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User profile fetched successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Invalid or missing token",
        },
      },
    },
  },
  "/api/v1/users/update-user": {
    put: {
      tags: ["Users"],
      summary: "Update user profile",
      description: "Update authenticated user profile information",
      operationId: "updateUserProfile",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                fullname: {
                  type: "string",
                  example: "John Updated Doe",
                  description: "User full name",
                },
                mobile: {
                  type: "string",
                  example: "+1987654321",
                  description: "User mobile number",
                },
                avatar: {
                  type: "string",
                  example: "http://example.com/new-avatar.jpg",
                  description: "User avatar URL",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "User profile updated successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      _id: { type: "string" },
                      email: { type: "string" },
                      fullname: { type: "string", example: "John Updated Doe" },
                      mobile: { type: "string", example: "+1987654321" },
                      avatar: { type: "string" },
                      isPremiumMember: { type: "boolean" },
                      role: { type: "string" },
                      updatedAt: { type: "string", format: "date-time" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User profile updated successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Invalid data",
        },
        401: {
          description: "Unauthorized - Invalid or missing token",
        },
      },
    },
  },
  "/api/v1/users/delete-user": {
    delete: {
      tags: ["Users"],
      summary: "Delete user account",
      description: "Permanently delete authenticated user account",
      operationId: "deleteUserAccount",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      responses: {
        200: {
          description: "User account deleted successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: { type: "object", example: {} },
                  message: {
                    type: "string",
                    example: "User account deleted successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Invalid or missing token",
        },
        404: {
          description: "User not found",
        },
      },
    },
  },
  "/api/v1/users/{id}/block": {
    put: {
      tags: ["Users - Admin"],
      summary: "Block a user",
      description: "Block a user account (Admin only)",
      operationId: "blockUser",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "User ID to block",
          schema: {
            type: "string",
            example: "507f1f77bcf86cd799439011",
          },
        },
      ],
      responses: {
        200: {
          description: "User blocked successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        type: "object",
                        properties: {
                          _id: { type: "string" },
                          email: { type: "string" },
                          fullname: { type: "string" },
                          isBlocked: { type: "boolean", example: true },
                        },
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User blocked successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "User is already blocked",
        },
        401: {
          description: "Unauthorized - Admin access required",
        },
        404: {
          description: "User not found",
        },
      },
    },
  },
  "/api/v1/users/{id}/unblock": {
    put: {
      tags: ["Users - Admin"],
      summary: "Unblock a user",
      description: "Unblock a user account (Admin only)",
      operationId: "unblockUser",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          description: "User ID to unblock",
          schema: {
            type: "string",
            example: "507f1f77bcf86cd799439011",
          },
        },
      ],
      responses: {
        200: {
          description: "User unblocked successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        type: "object",
                        properties: {
                          _id: { type: "string" },
                          email: { type: "string" },
                          fullname: { type: "string" },
                          isBlocked: { type: "boolean", example: false },
                        },
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User unblocked successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "User is not blocked",
        },
        401: {
          description: "Unauthorized - Admin access required",
        },
        404: {
          description: "User not found",
        },
      },
    },
  },
  "/api/v1/users/export": {
    get: {
      tags: ["Users - Admin"],
      summary: "Export all users",
      description: "Export all users data as XLSX file (Admin only)",
      operationId: "exportUsers",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      responses: {
        200: {
          description: "Users exported successfully as XLSX file",
          content: {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
              {
                schema: {
                  type: "string",
                  format: "binary",
                },
              },
          },
          headers: {
            "Content-Disposition": {
              description: "Attachment filename",
              schema: {
                type: "string",
                example: 'attachment; filename="users_export_2024-01-15.xlsx"',
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Admin access required",
        },
      },
    },
  },
};
