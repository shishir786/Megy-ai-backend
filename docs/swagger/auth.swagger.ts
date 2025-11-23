export const authSwagger = {
  "/api/v1/auth/register": {
    post: {
      tags: ["Auth"],
      summary: "Register a new user",
      description: "Create a new user account with avatar upload support",
      operationId: "registerUser",
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["email", "password", "fullname", "mobile"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "user@example.com",
                },
                password: {
                  type: "string",
                  format: "password",
                  minLength: 6,
                  example: "SecurePass123",
                },
                fullname: {
                  type: "string",
                  example: "John Doe",
                },
                mobile: {
                  type: "string",
                  example: "+1234567890",
                },
                avatar: {
                  type: "string",
                  format: "binary",
                  description: "User profile picture",
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "User registered successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 201 },
                  data: {
                    type: "object",
                    properties: {
                      user: {
                        type: "object",
                        properties: {
                          _id: {
                            type: "string",
                            example: "507f1f77bcf86cd799439011",
                          },
                          email: {
                            type: "string",
                            example: "user@example.com",
                          },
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
                        },
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User registered successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Missing or invalid fields",
        },
        409: {
          description: "Conflict - Email already exists",
        },
      },
    },
  },
  "/api/v1/auth/login": {
    post: {
      tags: ["Auth"],
      summary: "Login user",
      description: "Authenticate user and return access/refresh tokens",
      operationId: "loginUser",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "password"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "user@example.com",
                },
                password: {
                  type: "string",
                  format: "password",
                  example: "SecurePass123",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Login successful",
          headers: {
            "Set-Cookie": {
              description: "Access and refresh tokens as HTTP-only cookies",
              schema: {
                type: "string",
              },
            },
          },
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
                          avatar: { type: "string" },
                          role: { type: "string" },
                        },
                      },
                      accessToken: {
                        type: "string",
                        example: "eyJhbGciOiJIUzI1NiIs...",
                      },
                      refreshToken: {
                        type: "string",
                        example: "eyJhbGciOiJIUzI1NiIs...",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User logged in successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Invalid credentials",
        },
      },
    },
  },
  "/api/v1/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "Logout user",
      description: "Invalidate user session and clear tokens",
      operationId: "logoutUser",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      responses: {
        200: {
          description: "Logout successful",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: { type: "object", example: {} },
                  message: {
                    type: "string",
                    example: "User logged out successfully",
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
  "/api/v1/auth/refresh-token": {
    post: {
      tags: ["Auth"],
      summary: "Refresh access token",
      description: "Get a new access token using refresh token",
      operationId: "refreshAccessToken",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["refreshToken"],
              properties: {
                refreshToken: {
                  type: "string",
                  example: "eyJhbGciOiJIUzI1NiIs...",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Token refreshed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      accessToken: { type: "string" },
                      refreshToken: { type: "string" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Access token refreshed",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized - Invalid refresh token",
        },
      },
    },
  },
  "/api/v1/auth/change-password": {
    post: {
      tags: ["Auth"],
      summary: "Change user password",
      description: "Change password for authenticated user",
      operationId: "changePassword",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["oldPassword", "newPassword"],
              properties: {
                oldPassword: {
                  type: "string",
                  format: "password",
                  example: "OldPass123",
                },
                newPassword: {
                  type: "string",
                  format: "password",
                  minLength: 6,
                  example: "NewPass456",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password changed successfully",
        },
        400: {
          description: "Bad Request - Old password incorrect",
        },
        401: {
          description: "Unauthorized",
        },
      },
    },
  },
  "/api/v1/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get current user",
      description: "Get authenticated user profile",
      operationId: "getCurrentUser",
      security: [{ bearerAuth: [] }, { cookieAuth: [] }],
      responses: {
        200: {
          description: "User profile retrieved",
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
                      fullname: { type: "string" },
                      mobile: { type: "string" },
                      avatar: { type: "string" },
                      isPremiumMember: { type: "boolean" },
                      role: { type: "string" },
                      createdAt: { type: "string", format: "date-time" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "User fetched successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Unauthorized",
        },
      },
    },
  },
  "/api/v1/auth/forgot-password": {
    post: {
      tags: ["Auth"],
      summary: "Request password reset",
      description: "Send OTP to user email for password reset",
      operationId: "forgotPassword",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "user@example.com",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "OTP sent successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  message: {
                    type: "string",
                    example: "Password reset OTP sent to email",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        404: {
          description: "User not found",
        },
      },
    },
  },
  "/api/v1/auth/verify-reset-otp": {
    post: {
      tags: ["Auth"],
      summary: "Verify password reset OTP",
      description: "Verify OTP and get reset token",
      operationId: "verifyResetOTP",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "otp"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  example: "user@example.com",
                },
                otp: {
                  type: "string",
                  example: "123456",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "OTP verified successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      resetToken: {
                        type: "string",
                        example: "eyJhbGciOiJIUzI1NiIs...",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "OTP verified successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid or expired OTP",
        },
      },
    },
  },
  "/api/v1/auth/reset-password": {
    post: {
      tags: ["Auth"],
      summary: "Reset password",
      description: "Reset user password using reset token",
      operationId: "resetPassword",
      parameters: [
        {
          in: "header",
          name: "Authorization",
          required: true,
          schema: {
            type: "string",
            example: "Bearer eyJhbGciOiJIUzI1NiIs...",
          },
          description: "Reset token from verify-reset-otp",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["newPassword"],
              properties: {
                newPassword: {
                  type: "string",
                  format: "password",
                  minLength: 6,
                  example: "NewSecurePass123",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password reset successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  message: {
                    type: "string",
                    example: "Password reset successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        401: {
          description: "Invalid or expired reset token",
        },
      },
    },
  },
  "/api/v1/auth/test-email": {
    post: {
      tags: ["Auth"],
      summary: "Test email configuration",
      description: "Send a test email (for debugging)",
      operationId: "testEmail",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["to"],
              properties: {
                to: {
                  type: "string",
                  format: "email",
                  example: "test@example.com",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Test email sent successfully",
        },
        500: {
          description: "Email configuration error",
        },
      },
    },
  },
};
