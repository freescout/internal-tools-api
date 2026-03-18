import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Internal Tools API",
      version: "1.0.0",
      description: "API for managing internal SaaS tools at TechCorp Solutions",
    },
    tags: [
      {
        name: "Tools",
        description: "Internal SaaS tools management",
      },
    ],
    servers: [
      {
        url: process.env.API_URL || "http://localhost:3000",
        description:
          process.env.NODE_ENV === "production"
            ? "Production server"
            : "Development server",
      },
    ],
    components: {
      schemas: {
        Tool: {
          type: "object",
          properties: {
            id: { type: "integer", example: 5 },
            name: { type: "string", example: "Confluence" },
            description: {
              type: "string",
              example: "Team collaboration and documentation",
            },
            vendor: { type: "string", example: "Atlassian" },
            website_url: {
              type: "string",
              example: "https://confluence.atlassian.com",
            },
            category_id: { type: "integer", example: 2 },
            monthly_cost: { type: "number", example: 5.5 },
            active_users_count: { type: "integer", example: 10 },
            owner_department: { type: "string", example: "Engineering" },
            status: {
              type: "string",
              enum: ["active", "deprecated", "trial"],
              example: "active",
            },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        ToolDetail: {
          allOf: [
            { $ref: "#/components/schemas/Tool" },
            {
              type: "object",
              properties: {
                total_monthly_cost: { type: "number", example: 55 },
                usage_metrics: {
                  type: "object",
                  properties: {
                    last_30_days: {
                      type: "object",
                      properties: {
                        total_sessions: { type: "integer", example: 127 },
                        avg_session_minutes: { type: "integer", example: 45 },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        Error: {
          type: "object",
          properties: {
            error: { type: "string", example: "Tool not found" },
            message: {
              type: "string",
              example: "Tool with ID 999 does not exist",
            },
          },
        },
        ValidationError: {
          type: "object",
          properties: {
            error: { type: "string", example: "Validation failed" },
            details: { type: "object" },
          },
        },
      },
    },
  },
  apis: ["./src/routes/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);
