export const adminSwagger = {
  "/api/v1/admin/register": {
    post: {
      tags: ["Admin"],
      summary: "Register a new admin (Super Admin Only)",
      description:
        "Create a new admin account with avatar upload support. Only accessible by super admin.",
      operationId: "registerAdmin",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: [
                "firstName",
                "lastName",
                "email",
                "mobile",
                "password",
              ],
              properties: {
                firstName: {
                  type: "string",
                  example: "John",
                },
                lastName: {
                  type: "string",
                  example: "Doe",
                },
                email: {
                  type: "string",
                  format: "email",
                  example: "admin@example.com",
                },
                mobile: {
                  type: "string",
                  example: "+1234567890",
                },
                password: {
                  type: "string",
                  format: "password",
                  minLength: 6,
                  example: "SecurePass123",
                },
                role: {
                  type: "string",
                  enum: ["admin", "superadmin"],
                  example: "admin",
                },
                avatar: {
                  type: "string",
                  format: "binary",
                  description: "Admin profile picture",
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Admin registered successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 201 },
                  data: {
                    type: "object",
                    properties: {
                      _id: {
                        type: "string",
                        example: "507f1f77bcf86cd799439011",
                      },
                      email: {
                        type: "string",
                        example: "admin@example.com",
                      },
                      fullname: { type: "string", example: "John Doe" },
                      mobile: { type: "string", example: "+1234567890" },
                      avatar: {
                        type: "string",
                        example: "http://example.com/avatar.jpg",
                      },
                      role: {
                        type: "string",
                        enum: ["admin", "superadmin"],
                        example: "admin",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Admin registered successfully",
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
        401: {
          description: "Unauthorized - Not authenticated",
        },
        403: {
          description: "Forbidden - Only super admins can register new admins",
        },
        409: {
          description: "Conflict - Email or mobile already exists",
        },
      },
    },
  },

  "/api/v1/admin/login": {
    post: {
      tags: ["Admin"],
      summary: "Admin login",
      description:
        "Authenticate an admin and receive access and refresh tokens",
      operationId: "loginAdmin",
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
                  example: "admin@example.com",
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
          description: "Admin logged in successfully",
          headers: {
            "Set-Cookie": {
              schema: {
                type: "string",
                example: "accessToken=xyz; refreshToken=abc",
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
                      admin: {
                        type: "object",
                        properties: {
                          _id: {
                            type: "string",
                            example: "507f1f77bcf86cd799439011",
                          },
                          email: {
                            type: "string",
                            example: "admin@example.com",
                          },
                          fullname: { type: "string", example: "John Doe" },
                          mobile: { type: "string", example: "+1234567890" },
                          avatar: { type: "string" },
                          role: {
                            type: "string",
                            enum: ["admin", "superadmin"],
                          },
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
                    example: "Admin logged in successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Missing email or password",
        },
        401: {
          description: "Unauthorized - Invalid credentials",
        },
        404: {
          description: "Not Found - Admin does not exist",
        },
      },
    },
  },

  "/api/v1/admin/logout": {
    post: {
      tags: ["Admin"],
      summary: "Admin logout",
      description: "Logout admin and clear authentication tokens",
      operationId: "logoutAdmin",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Admin logged out successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: { type: "object" },
                  message: {
                    type: "string",
                    example: "Admin logged out successfully",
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

  "/api/v1/admin/refresh-token": {
    post: {
      tags: ["Admin"],
      summary: "Refresh access token",
      description: "Generate a new access token using a refresh token",
      operationId: "refreshAdminAccessToken",
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                refreshToken: {
                  type: "string",
                  description: "Refresh token (if not using cookies)",
                  example: "eyJhbGciOiJIUzI1NiIs...",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Access token refreshed successfully",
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
          description: "Unauthorized - Invalid or expired refresh token",
        },
      },
    },
  },

  "/api/v1/admin/change-password": {
    post: {
      tags: ["Admin"],
      summary: "Change admin password",
      description: "Change the password for the authenticated admin",
      operationId: "changeAdminPassword",
      security: [
        {
          bearerAuth: [],
        },
      ],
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
                  example: "NewSecurePass456",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Password changed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: { type: "object" },
                  message: {
                    type: "string",
                    example: "Password changed successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Invalid old password",
        },
        401: {
          description: "Unauthorized",
        },
        404: {
          description: "Admin not found",
        },
      },
    },
  },

  "/api/v1/admin/me": {
    get: {
      tags: ["Admin"],
      summary: "Get current admin",
      description: "Retrieve the authenticated admin's information",
      operationId: "getCurrentAdmin",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Admin fetched successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: {
                    type: "object",
                    properties: {
                      admin: {
                        type: "object",
                        properties: {
                          _id: { type: "string" },
                          email: { type: "string" },
                          fullname: { type: "string" },
                          mobile: { type: "string" },
                          avatar: { type: "string" },
                          role: {
                            type: "string",
                            enum: ["admin", "superadmin"],
                          },
                        },
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Admin fetched successfully",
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

  "/api/v1/admin/forgot-password": {
    post: {
      tags: ["Admin"],
      summary: "Forgot password - Send OTP",
      description:
        "Send a one-time password to the admin's email for password reset",
      operationId: "forgotAdminPassword",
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
                  example: "admin@example.com",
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
                  data: {
                    type: "object",
                    properties: {
                      email: { type: "string" },
                      expiresIn: { type: "string", example: "10 minutes" },
                      message: {
                        type: "string",
                        example: "OTP sent successfully",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Password reset OTP sent to your email",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Email is required",
        },
        404: {
          description: "Admin with this email does not exist",
        },
        429: {
          description: "Too Many Requests - Rate limit exceeded",
        },
      },
    },
  },

  "/api/v1/admin/verify-reset-otp": {
    post: {
      tags: ["Admin"],
      summary: "Verify password reset OTP",
      description:
        "Verify the OTP sent to the admin's email and receive a reset token",
      operationId: "verifyAdminResetOTP",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["otp"],
              properties: {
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
                      expiresIn: { type: "string", example: "15 minutes" },
                      message: {
                        type: "string",
                        example: "OTP verified successfully",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "OTP verified. You can now reset your password.",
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
        404: {
          description: "Admin not found",
        },
        429: {
          description: "Too Many Requests",
        },
      },
    },
  },

  "/api/v1/admin/reset-password": {
    post: {
      tags: ["Admin"],
      summary: "Reset password",
      description: "Reset the admin's password using the reset token",
      operationId: "resetAdminPassword",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["newPassword", "confirmPassword"],
              properties: {
                newPassword: {
                  type: "string",
                  format: "password",
                  minLength: 6,
                  example: "NewSecurePass123",
                },
                confirmPassword: {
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
                  data: {
                    type: "object",
                    properties: {
                      message: {
                        type: "string",
                        example: "Password reset successful",
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example:
                      "Password has been reset successfully. Please login with your new password.",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Passwords do not match or invalid",
        },
        401: {
          description: "Invalid or expired reset token",
        },
        404: {
          description: "Admin not found",
        },
      },
    },
  },

  "/api/v1/admin/update-profile": {
    put: {
      tags: ["Admin"],
      summary: "Update admin profile",
      description: "Update the authenticated admin's profile information",
      operationId: "updateAdminProfile",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                firstName: {
                  type: "string",
                  example: "John",
                },
                lastName: {
                  type: "string",
                  example: "Smith",
                },
                email: {
                  type: "string",
                  format: "email",
                  example: "admin.new@example.com",
                },
                mobile: {
                  type: "string",
                  example: "+9876543210",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Admin updated successfully",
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
                      role: { type: "string" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Admin updated successfully",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - No fields provided",
        },
        401: {
          description: "Unauthorized",
        },
        404: {
          description: "Admin not found",
        },
      },
    },
  },

  "/api/v1/admin/update-avatar": {
    patch: {
      tags: ["Admin"],
      summary: "Update admin avatar",
      description: "Update the authenticated admin's profile picture",
      operationId: "updateAdminAvatar",
      security: [
        {
          bearerAuth: [],
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["avatar"],
              properties: {
                avatar: {
                  type: "string",
                  format: "binary",
                  description: "New profile picture",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Avatar updated successfully",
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
                      role: { type: "string" },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Avatar updated",
                  },
                  success: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Avatar file is required",
        },
        401: {
          description: "Unauthorized",
        },
      },
    },
  },

  "/api/v1/admin/delete-account": {
    delete: {
      tags: ["Admin"],
      summary: "Delete admin account (Super Admin Only)",
      description:
        "Permanently delete an admin account. Only accessible by super admin.",
      operationId: "deleteAdminAccount",
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        200: {
          description: "Admin deleted successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: { type: "number", example: 200 },
                  data: { type: "object" },
                  message: {
                    type: "string",
                    example: "Admin deleted successfully",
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
        403: {
          description:
            "Forbidden - Only super admins can delete admin accounts",
        },
        404: {
          description: "Admin not found",
        },
      },
    },
  },
};
