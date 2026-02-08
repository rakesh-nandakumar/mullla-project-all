require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const { createProxyMiddleware } = require("http-proxy-middleware");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
const {
  authMiddleware,
  optionalAuthMiddleware,
} = require("./middleware/auth.middleware");

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // Disable for Swagger UI
  }),
);

// CORS configuration
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);

// Logging
app.use(morgan("dev"));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});
app.use(limiter);

// Body parsing
app.use(express.json());

// API Documentation (Swagger)
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "Mulla Shop API Documentation",
  }),
);

// Swagger JSON endpoint
app.get("/api-docs.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "api-gateway" });
});

// Service URLs
const AUTH_SERVICE_URL =
  process.env.AUTH_SERVICE_URL || "http://localhost:3001";
const PRODUCT_SERVICE_URL =
  process.env.PRODUCT_SERVICE_URL || "http://localhost:3002";
const ORDER_SERVICE_URL =
  process.env.ORDER_SERVICE_URL || "http://localhost:3003";

// Proxy options factory
const createProxyOptions = (target) => ({
  target,
  changeOrigin: true,
  pathRewrite: (path, req) => path,
  onError: (err, req, res) => {
    console.error(`[API Gateway] Proxy error: ${err.message}`);
    res.status(503).json({
      success: false,
      message: "Service temporarily unavailable",
    });
  },
  onProxyReq: (proxyReq, req, res) => {
    // Forward admin info if authenticated
    if (req.admin) {
      proxyReq.setHeader("X-Admin-Id", req.admin.id);
      proxyReq.setHeader("X-Admin-Email", req.admin.email);
    }

    // Handle body for POST/PUT/PATCH
    if (req.body && Object.keys(req.body).length > 0) {
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader("Content-Type", "application/json");
      proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
    }
  },
});

// Auth routes - no authentication needed
app.use(
  "/api/auth",
  createProxyMiddleware(createProxyOptions(AUTH_SERVICE_URL)),
);

// Product routes - public read, protected write
app.get(
  "/api/products*",
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.get(
  "/api/categories*",
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);

// Protected product routes (admin only)
app.post(
  "/api/products*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.put(
  "/api/products*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.patch(
  "/api/products*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.delete(
  "/api/products*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);

// Protected category routes (admin only)
app.post(
  "/api/categories*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.put(
  "/api/categories*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);
app.delete(
  "/api/categories*",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(PRODUCT_SERVICE_URL)),
);

// Order routes
// Public: create order (guest checkout)
app.post(
  "/api/orders",
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);

// Public: get order by number (for order tracking)
app.get(
  "/api/orders/number/:orderNumber",
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);

// Protected order routes (admin only)
app.get(
  "/api/orders",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);
app.get(
  "/api/orders/stats",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);
app.get(
  "/api/orders/:id",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);
app.patch(
  "/api/orders/:id/status",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);
app.get(
  "/api/orders/:id/events",
  authMiddleware,
  createProxyMiddleware(createProxyOptions(ORDER_SERVICE_URL)),
);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("[API Gateway Error]:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// Start server
function startServer() {
  app.listen(PORT, () => {
    console.log(`[API Gateway] Running on port ${PORT}`);
    console.log(`[API Gateway] Auth Service: ${AUTH_SERVICE_URL}`);
    console.log(`[API Gateway] Product Service: ${PRODUCT_SERVICE_URL}`);
    console.log(`[API Gateway] Order Service: ${ORDER_SERVICE_URL}`);
  });
}

// Export for testing
module.exports = { app, startServer };

// Start server if not in test mode
if (process.env.NODE_ENV !== "test") {
  startServer();
}
