export const copyrightSwagger = {
  "/api/copyright/check": {
    post: {
      tags: ["Copyright"],
      summary: "Check copyright for Instagram video",
      description:
        "Analyzes an Instagram reel/post for copyrighted music. Downloads video, extracts audio, performs ACRCloud fingerprinting, and returns copyright risk analysis.",
      operationId: "checkCopyright",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["url"],
              properties: {
                url: {
                  type: "string",
                  format: "uri",
                  description: "Instagram reel or post URL",
                  example: "https://www.instagram.com/reel/CxYz123456/",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Copyright check completed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: {
                    type: "number",
                    example: 200,
                  },
                  data: {
                    type: "object",
                    properties: {
                      url: {
                        type: "string",
                        example: "https://www.instagram.com/reel/CxYz123456/",
                      },
                      copyright: {
                        type: "object",
                        properties: {
                          copyrighted: {
                            type: "boolean",
                            description:
                              "Whether copyrighted content was detected",
                            example: true,
                          },
                          riskLevel: {
                            type: "string",
                            enum: ["high", "medium", "low", "unknown"],
                            description: "Copyright risk level",
                            example: "high",
                          },
                          owner: {
                            type: "string",
                            nullable: true,
                            description: "Copyright owner/label",
                            example: "Universal Music Group",
                          },
                          notes: {
                            type: "string",
                            description:
                              "Additional notes about copyright status",
                            example: "Major label detected: UMG",
                          },
                        },
                      },
                      detection: {
                        type: "object",
                        properties: {
                          success: {
                            type: "boolean",
                            description:
                              "Whether music was successfully detected",
                            example: true,
                          },
                          title: {
                            type: "string",
                            nullable: true,
                            description: "Song title",
                            example: "Shape of You",
                          },
                          artist: {
                            type: "string",
                            nullable: true,
                            description: "Artist name",
                            example: "Ed Sheeran",
                          },
                          album: {
                            type: "string",
                            nullable: true,
                            description: "Album name",
                            example: "÷ (Divide)",
                          },
                          label: {
                            type: "string",
                            nullable: true,
                            description: "Music label",
                            example: "Atlantic Records",
                          },
                          confidence: {
                            type: "number",
                            nullable: true,
                            description: "Detection confidence score (0-100)",
                            example: 95.8,
                          },
                        },
                      },
                    },
                  },
                  message: {
                    type: "string",
                    example: "Copyright check completed successfully",
                  },
                  success: {
                    type: "boolean",
                    example: true,
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Bad Request - Invalid URL or not an Instagram link",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: {
                    type: "number",
                    example: 400,
                  },
                  message: {
                    type: "string",
                    example: "URL must be an Instagram link",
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
            },
          },
        },
        500: {
          description:
            "Server Error - Failed to process video or copyright check failed",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  statusCode: {
                    type: "number",
                    example: 500,
                  },
                  message: {
                    type: "string",
                    example: "Copyright check failed",
                  },
                  success: {
                    type: "boolean",
                    example: false,
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};
