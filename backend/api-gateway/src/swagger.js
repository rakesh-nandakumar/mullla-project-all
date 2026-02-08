const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Mulla Shop API",
      version: "1.0.0",
      description: `
# Enterprise E-Commerce API

A cloud-based distributed e-commerce platform built with microservices architecture.

## Architecture Overview

This API Gateway routes requests to the following microservices:
- **Auth Service** - User authentication and authorization (JWT-based)
- **Product Service** - Product catalog and inventory management
- **Order Service** - Order processing and management

## Authentication

Protected endpoints require a valid JWT token in the Authorization header:
\`\`\`
Authorization: Bearer <your-jwt-token>
\`\`\`

## Rate Limiting

API requests are rate-limited to 100 requests per 15 minutes per IP address.
      `,
      contact: {
        name: "API Support",
        email: "support@mullashop.com",
      },
      license: {
        name: "MIT",
        url: "https://opensource.org/licenses/MIT",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Development server",
      },
      {
        url: "https://api.mullashop.com",
        description: "Production server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT token obtained from /api/auth/login",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Error message" },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "admin@mullashop.com",
            },
            password: {
              type: "string",
              format: "password",
              example: "password123",
            },
          },
        },
        LoginResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            data: {
              type: "object",
              properties: {
                token: {
                  type: "string",
                  example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                },
                admin: {
                  type: "object",
                  properties: {
                    id: { type: "integer", example: 1 },
                    email: { type: "string", example: "admin@mullashop.com" },
                    name: { type: "string", example: "Admin User" },
                  },
                },
              },
            },
          },
        },
        RegisterRequest: {
          type: "object",
          required: ["email", "password", "name"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "newadmin@mullashop.com",
            },
            password: {
              type: "string",
              format: "password",
              minLength: 6,
              example: "securepass123",
            },
            name: { type: "string", example: "New Admin" },
          },
        },
        Product: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Premium Wireless Headphones" },
            description: {
              type: "string",
              example: "High-quality noise-cancelling headphones",
            },
            price: { type: "number", format: "float", example: 299.99 },
            stock_quantity: { type: "integer", example: 50 },
            category_id: { type: "integer", example: 1 },
            image_url: {
              type: "string",
              example: "https://picsum.photos/seed/product1/600/600",
            },
            is_featured: { type: "boolean", example: true },
            is_active: { type: "boolean", example: true },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        ProductCreate: {
          type: "object",
          required: ["name", "price"],
          properties: {
            name: { type: "string", example: "New Product" },
            description: { type: "string", example: "Product description" },
            price: { type: "number", format: "float", example: 99.99 },
            stock_quantity: { type: "integer", example: 100 },
            category_id: { type: "integer", example: 1 },
            image_url: {
              type: "string",
              example: "https://example.com/image.jpg",
            },
            is_featured: { type: "boolean", example: false },
          },
        },
        Category: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Electronics" },
            slug: { type: "string", example: "electronics" },
            description: {
              type: "string",
              example: "Electronic devices and gadgets",
            },
            image_url: {
              type: "string",
              example: "https://picsum.photos/seed/cat1/600/600",
            },
            product_count: { type: "integer", example: 15 },
          },
        },
        Order: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            order_number: { type: "string", example: "ORD-20240101-ABC123" },
            customer_email: { type: "string", example: "customer@example.com" },
            customer_name: { type: "string", example: "John Doe" },
            status: {
              type: "string",
              enum: [
                "pending",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
              ],
              example: "pending",
            },
            total_amount: { type: "number", format: "float", example: 599.98 },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  product_id: { type: "integer", example: 1 },
                  product_name: {
                    type: "string",
                    example: "Premium Wireless Headphones",
                  },
                  quantity: { type: "integer", example: 2 },
                  unit_price: {
                    type: "number",
                    format: "float",
                    example: 299.99,
                  },
                },
              },
            },
            shipping_address: {
              type: "string",
              example: "123 Main St, City, Country",
            },
            created_at: { type: "string", format: "date-time" },
          },
        },
        OrderCreate: {
          type: "object",
          required: [
            "customer_email",
            "customer_name",
            "items",
            "shipping_address",
          ],
          properties: {
            customer_email: {
              type: "string",
              format: "email",
              example: "customer@example.com",
            },
            customer_name: { type: "string", example: "John Doe" },
            customer_phone: { type: "string", example: "+1234567890" },
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["product_id", "quantity"],
                properties: {
                  product_id: { type: "integer", example: 1 },
                  quantity: { type: "integer", minimum: 1, example: 2 },
                },
              },
            },
            shipping_address: {
              type: "string",
              example: "123 Main St, City, Country",
            },
            billing_address: {
              type: "string",
              example: "123 Main St, City, Country",
            },
            notes: { type: "string", example: "Please deliver before noon" },
          },
        },
        OrderStats: {
          type: "object",
          properties: {
            total_orders: { type: "integer", example: 150 },
            total_revenue: {
              type: "number",
              format: "float",
              example: 45000.0,
            },
            pending_orders: { type: "integer", example: 10 },
            delivered_orders: { type: "integer", example: 120 },
          },
        },
        PaginatedProducts: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/Product" },
            },
            pagination: {
              type: "object",
              properties: {
                page: { type: "integer", example: 1 },
                limit: { type: "integer", example: 10 },
                total: { type: "integer", example: 100 },
                totalPages: { type: "integer", example: 10 },
              },
            },
          },
        },
      },
    },
    tags: [
      {
        name: "Authentication",
        description: "User authentication and authorization",
      },
      { name: "Products", description: "Product catalog management" },
      { name: "Categories", description: "Product categories" },
      { name: "Orders", description: "Order management" },
    ],
  },
  apis: ["./src/routes/*.js", "./src/swagger-routes.js"],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
