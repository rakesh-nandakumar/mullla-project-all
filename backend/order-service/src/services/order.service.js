const { getPool } = require("../config/database");
const { publishEvent } = require("../events/publisher");
const axios = require("axios");

const PRODUCT_SERVICE_URL =
  process.env.PRODUCT_SERVICE_URL || "http://localhost:3002";

class OrderService {
  /**
   * Generate unique order ID
   */
  generateOrderId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `ord-${timestamp}-${random}`;
  }

  /**
   * Generate order number
   */
  generateOrderNumber() {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 100000)
      .toString()
      .padStart(5, "0");
    return `ORD-${year}-${random}`;
  }

  /**
   * Get all orders with optional filtering
   */
  async getAllOrders(filters = {}) {
    const pool = getPool();
    let query = "SELECT * FROM orders WHERE 1=1";
    const params = [];

    if (filters.status) {
      query += " AND status = ?";
      params.push(filters.status);
    }

    if (filters.email) {
      query += " AND customer_email = ?";
      params.push(filters.email);
    }

    query += " ORDER BY created_at DESC";

    if (filters.limit) {
      query += " LIMIT ?";
      params.push(parseInt(filters.limit));
    }

    const [orders] = await pool.query(query, params);

    // Fetch items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await this.getOrderItems(order.id);
        return this.formatOrder(order, items);
      }),
    );

    return ordersWithItems;
  }

  /**
   * Get order items
   */
  async getOrderItems(orderId) {
    const pool = getPool();
    const [items] = await pool.query(
      "SELECT * FROM order_items WHERE order_id = ?",
      [orderId],
    );
    return items.map((item) => ({
      productId: item.product_id,
      name: item.product_name,
      price: parseFloat(item.price),
      quantity: item.quantity,
    }));
  }

  /**
   * Format order response
   */
  formatOrder(order, items) {
    return {
      id: order.id,
      orderNumber: order.order_number,
      customer: {
        name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone,
      },
      shippingAddress: {
        street: order.shipping_street,
        city: order.shipping_city,
        state: order.shipping_state,
        zipCode: order.shipping_zip,
        country: order.shipping_country,
      },
      billingAddress: {
        street: order.billing_street,
        city: order.billing_city,
        state: order.billing_state,
        zipCode: order.billing_zip,
        country: order.billing_country,
      },
      items,
      subtotal: parseFloat(order.subtotal),
      shipping: parseFloat(order.shipping),
      total: parseFloat(order.total),
      paymentMethod: order.payment_method,
      status: order.status,
      createdAt: order.created_at,
    };
  }

  /**
   * Get an order by ID
   */
  async getOrderById(id) {
    const pool = getPool();
    const [orders] = await pool.query("SELECT * FROM orders WHERE id = ?", [
      id,
    ]);

    if (orders.length === 0) {
      return null;
    }

    const items = await this.getOrderItems(id);
    return this.formatOrder(orders[0], items);
  }

  /**
   * Get an order by order number
   */
  async getOrderByNumber(orderNumber) {
    const pool = getPool();
    const [orders] = await pool.query(
      "SELECT * FROM orders WHERE order_number = ?",
      [orderNumber],
    );

    if (orders.length === 0) {
      return null;
    }

    const items = await this.getOrderItems(orders[0].id);
    return this.formatOrder(orders[0], items);
  }

  /**
   * Create a new order
   */
  async createOrder(orderData) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const orderId = this.generateOrderId();
      const orderNumber = this.generateOrderNumber();

      // Check stock availability
      try {
        const stockCheck = await axios.post(
          `${PRODUCT_SERVICE_URL}/api/products/check-stock`,
          {
            items: orderData.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        );

        if (!stockCheck.data.available) {
          throw new Error("Some items are out of stock");
        }
      } catch (error) {
        if (error.response) {
          throw new Error("Failed to verify stock availability");
        }
        // If product service is down, continue without stock check in dev
        console.warn("[Order Service] Could not verify stock, continuing...");
      }

      // Insert order
      await connection.query(
        `INSERT INTO orders (
          id, order_number, customer_name, customer_email, customer_phone,
          shipping_street, shipping_city, shipping_state, shipping_zip, shipping_country,
          billing_street, billing_city, billing_state, billing_zip, billing_country,
          subtotal, shipping, total, payment_method, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          orderNumber,
          orderData.customer.name,
          orderData.customer.email,
          orderData.customer.phone,
          orderData.shippingAddress.street,
          orderData.shippingAddress.city,
          orderData.shippingAddress.state,
          orderData.shippingAddress.zipCode,
          orderData.shippingAddress.country,
          orderData.billingAddress.street,
          orderData.billingAddress.city,
          orderData.billingAddress.state,
          orderData.billingAddress.zipCode,
          orderData.billingAddress.country,
          orderData.subtotal,
          orderData.shipping || 0,
          orderData.total,
          orderData.paymentMethod,
          "pending",
        ],
      );

      // Insert order items
      for (const item of orderData.items) {
        await connection.query(
          "INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES (?, ?, ?, ?, ?)",
          [orderId, item.productId, item.name, item.price, item.quantity],
        );
      }

      // Log order event
      await connection.query(
        "INSERT INTO order_events (order_id, event_type, new_status) VALUES (?, ?, ?)",
        [orderId, "ORDER_CREATED", "pending"],
      );

      // Decrease stock INSIDE the transaction — rollback order if stock fails
      try {
        const stockResponse = await axios.post(
          `${PRODUCT_SERVICE_URL}/api/products/decrease-stock`,
          {
            items: orderData.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        );

        if (!stockResponse.data.success) {
          throw new Error("Stock decrease failed");
        }
      } catch (error) {
        // Stock decrease failed — rollback the entire order
        await connection.rollback();
        if (error.response && error.response.data) {
          throw new Error(
            error.response.data.message || "Failed to reserve stock",
          );
        }
        throw new Error("Failed to reserve stock: " + error.message);
      }

      await connection.commit();

      const order = await this.getOrderById(orderId);

      // Publish ORDER_CREATED event
      publishEvent("ORDER_CREATED", order);

      return order;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update order status
   */
  async updateOrderStatus(id, newStatus, adminId = null) {
    const pool = getPool();

    const order = await this.getOrderById(id);
    if (!order) {
      throw new Error("Order not found");
    }

    const oldStatus = order.status;
    const validStatuses = [
      "pending",
      "approved",
      "dispatched",
      "delivered",
      "cancelled",
    ];

    if (!validStatuses.includes(newStatus)) {
      throw new Error("Invalid status");
    }

    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [
      newStatus,
      id,
    ]);

    // Log order event
    await pool.query(
      "INSERT INTO order_events (order_id, event_type, old_status, new_status, metadata) VALUES (?, ?, ?, ?, ?)",
      [id, "STATUS_UPDATED", oldStatus, newStatus, JSON.stringify({ adminId })],
    );

    const updatedOrder = await this.getOrderById(id);

    // Publish ORDER_STATUS_UPDATED event
    publishEvent("ORDER_STATUS_UPDATED", {
      order: updatedOrder,
      oldStatus,
      newStatus,
    });

    return updatedOrder;
  }

  /**
   * Get order statistics
   */
  async getOrderStats() {
    const pool = getPool();

    const [totalResult] = await pool.query(
      "SELECT COUNT(*) as count FROM orders",
    );
    const [statusCounts] = await pool.query(
      "SELECT status, COUNT(*) as count FROM orders GROUP BY status",
    );
    const [revenueResult] = await pool.query(
      "SELECT SUM(total) as revenue FROM orders WHERE status != 'cancelled'",
    );
    const [todayResult] = await pool.query(
      "SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()",
    );

    const statusMap = {};
    statusCounts.forEach((row) => {
      statusMap[row.status] = row.count;
    });

    return {
      total: totalResult[0].count,
      today: todayResult[0].count,
      revenue: parseFloat(revenueResult[0].revenue) || 0,
      byStatus: statusMap,
    };
  }

  /**
   * Get order events/history
   */
  async getOrderEvents(orderId) {
    const pool = getPool();
    const [events] = await pool.query(
      "SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at DESC",
      [orderId],
    );
    return events;
  }
}

module.exports = new OrderService();
