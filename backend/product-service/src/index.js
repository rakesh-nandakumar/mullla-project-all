require("dotenv").config();
const express = require("express");
const cors = require("cors");
const productRoutes = require("./routes/product.routes");
const categoryRoutes = require("./routes/category.routes");
const { initDatabase } = require("./config/database");

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "product-service" });
});

// Routes
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("[Product Service Error]:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      console.log(`[Product Service] Running on port ${PORT}`);
    });
  } catch (error) {
    console.error("[Product Service] Failed to start:", error);
    process.exit(1);
  }
}

// Export for testing
module.exports = { app, startServer };

// Start server if not in test mode
if (process.env.NODE_ENV !== "test") {
  startServer();
}
