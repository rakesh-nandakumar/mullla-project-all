require('dotenv').config();
const express = require('express');
const cors = require('cors');
const orderRoutes = require('./routes/order.routes');
const { initDatabase } = require('./config/database');
const { initEventHandlers } = require('./events/handlers');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'order-service' });
});

// Routes
app.use('/api/orders', orderRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Order Service Error]:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    initEventHandlers();
    app.listen(PORT, () => {
      console.log(`[Order Service] Running on port ${PORT}`);
    });
  } catch (error) {
    console.error('[Order Service] Failed to start:', error);
    process.exit(1);
  }
}

// Export for testing
module.exports = { app, startServer };

// Start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  startServer();
}
