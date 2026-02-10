/**
 * Order Service Tests
 */

const request = require("supertest");

// Mock data
const mockOrders = [
  {
    id: "ord-001",
    order_number: "ORD-2024-001",
    customer_name: "Test User",
    customer_email: "test@example.com",
    customer_phone: "+1234567890",
    shipping_street: "123 Test St",
    shipping_city: "Test City",
    shipping_state: "TS",
    shipping_zip: "12345",
    shipping_country: "USA",
    billing_street: "123 Test St",
    billing_city: "Test City",
    billing_state: "TS",
    billing_zip: "12345",
    billing_country: "USA",
    subtotal: 99.99,
    shipping: 0,
    total: 99.99,
    payment_method: "cash_on_delivery",
    status: "pending",
    created_at: new Date().toISOString(),
  },
];

const mockOrderItems = [
  {
    order_id: "ord-001",
    product_id: "prod-001",
    product_name: "Test Product",
    price: 99.99,
    quantity: 1,
  },
];

// Mock database
jest.mock("../src/config/database", () => ({
  getPool: () => ({
    query: jest.fn().mockImplementation((query, params) => {
      if (query.includes("SELECT * FROM orders WHERE 1=1")) {
        return [mockOrders];
      }
      if (query.includes("SELECT * FROM orders WHERE id")) {
        const order = mockOrders.find((o) => o.id === params[0]);
        return [[order || null]];
      }
      if (query.includes("SELECT * FROM orders WHERE order_number")) {
        const order = mockOrders.find((o) => o.order_number === params[0]);
        return [[order || null]];
      }
      if (query.includes("SELECT * FROM order_items")) {
        const items = mockOrderItems.filter((i) => i.order_id === params[0]);
        return [items];
      }
      if (query.includes("COUNT(*) as count FROM orders")) {
        return [[{ count: mockOrders.length }]];
      }
      if (query.includes("SELECT status, COUNT(*)")) {
        return [[{ status: "pending", count: 1 }]];
      }
      if (query.includes("SUM(total)")) {
        return [[{ revenue: 99.99 }]];
      }
      return [[]];
    }),
    getConnection: jest.fn().mockResolvedValue({
      beginTransaction: jest.fn(),
      query: jest.fn().mockResolvedValue([{ insertId: 1 }]),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
    }),
  }),
  initDatabase: jest.fn().mockResolvedValue(true),
  closeDatabase: jest.fn().mockResolvedValue(true),
}));

// Mock axios for product service calls
jest.mock("axios", () => ({
  post: jest.fn().mockResolvedValue({ data: { available: true, data: [] } }),
}));

// Mock event publisher
jest.mock("../src/events/publisher", () => ({
  publishEvent: jest.fn(),
}));

process.env.NODE_ENV = "test";

const { app } = require("../src/index");

describe("Order Service", () => {
  describe("Health Check", () => {
    it("should return ok status", async () => {
      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.service).toBe("order-service");
    });
  });

  describe("GET /api/orders", () => {
    it("should return all orders", async () => {
      const res = await request(app).get("/api/orders");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should filter by status", async () => {
      const res = await request(app).get("/api/orders?status=pending");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe("GET /api/orders/stats", () => {
    it("should return order statistics", async () => {
      const res = await request(app).get("/api/orders/stats");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("total");
      expect(res.body.data).toHaveProperty("revenue");
    });
  });

  describe("GET /api/orders/:id", () => {
    it("should return an order by ID", async () => {
      const res = await request(app).get("/api/orders/ord-001");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should return 404 for non-existent order", async () => {
      const res = await request(app).get("/api/orders/non-existent");

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/orders/number/:orderNumber", () => {
    it("should return an order by order number", async () => {
      const res = await request(app).get("/api/orders/number/ORD-2024-001");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe("POST /api/orders", () => {
    it("should create a new order", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          customer: {
            name: "John Doe",
            email: "john@example.com",
            phone: "+1234567890",
          },
          shippingAddress: {
            street: "123 Main St",
            city: "New York",
            state: "NY",
            zipCode: "10001",
            country: "USA",
          },
          billingAddress: {
            street: "123 Main St",
            city: "New York",
            state: "NY",
            zipCode: "10001",
            country: "USA",
          },
          items: [
            {
              productId: "prod-001",
              name: "Test Product",
              price: 99.99,
              quantity: 1,
            },
          ],
          subtotal: 99.99,
          shipping: 0,
          total: 99.99,
          paymentMethod: "cash_on_delivery",
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it("should reject order without customer", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          items: [
            { productId: "prod-001", name: "Test", price: 99.99, quantity: 1 },
          ],
          total: 99.99,
          paymentMethod: "cash_on_delivery",
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject order without items", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          customer: { name: "John", email: "john@example.com", phone: "123" },
          shippingAddress: {
            street: "123 St",
            city: "NYC",
            state: "NY",
            zipCode: "10001",
            country: "USA",
          },
          billingAddress: {
            street: "123 St",
            city: "NYC",
            state: "NY",
            zipCode: "10001",
            country: "USA",
          },
          items: [],
          total: 0,
          paymentMethod: "cash_on_delivery",
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /api/orders/:id/status", () => {
    it("should update order status", async () => {
      const res = await request(app)
        .patch("/api/orders/ord-001/status")
        .send({ status: "approved" });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should reject missing status", async () => {
      const res = await request(app)
        .patch("/api/orders/ord-001/status")
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
