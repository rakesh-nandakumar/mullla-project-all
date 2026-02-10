const express = require("express");
const { body, validationResult } = require("express-validator");
const orderService = require("../services/order.service");

const router = express.Router();

/**
 * @route GET /api/orders
 * @desc Get all orders with optional filters
 */
router.get("/", async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      email: req.query.email,
      limit: req.query.limit,
    };

    const orders = await orderService.getAllOrders(filters);
    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/orders/stats
 * @desc Get order statistics
 */
router.get("/stats", async (req, res, next) => {
  try {
    const stats = await orderService.getOrderStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/orders/:id
 * @desc Get an order by ID
 */
router.get("/:id", async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/orders/number/:orderNumber
 * @desc Get an order by order number
 */
router.get("/number/:orderNumber", async (req, res, next) => {
  try {
    const order = await orderService.getOrderByNumber(req.params.orderNumber);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route POST /api/orders
 * @desc Create a new order
 */
router.post(
  "/",
  [
    body("customer.name").notEmpty().withMessage("Customer name is required"),
    body("customer.email").isEmail().withMessage("Valid email is required"),
    body("customer.phone").notEmpty().withMessage("Phone is required"),
    body("shippingAddress")
      .isObject()
      .withMessage("Shipping address is required"),
    body("billingAddress")
      .isObject()
      .withMessage("Billing address is required"),
    body("items")
      .isArray({ min: 1 })
      .withMessage("At least one item is required"),
    body("paymentMethod").notEmpty().withMessage("Payment method is required"),
    body("total")
      .isFloat({ min: 0 })
      .withMessage("Total must be a positive number"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const order = await orderService.createOrder(req.body);
      res.status(201).json({
        success: true,
        message: "Order created successfully",
        data: order,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  },
);

/**
 * @route PATCH /api/orders/:id/status
 * @desc Update order status
 */
router.patch(
  "/:id/status",
  [body("status").notEmpty().withMessage("Status is required")],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const adminId = req.headers["x-admin-id"];
      const order = await orderService.updateOrderStatus(
        req.params.id,
        req.body.status,
        adminId,
      );

      res.json({
        success: true,
        message: "Order status updated successfully",
        data: order,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  },
);

/**
 * @route GET /api/orders/:id/events
 * @desc Get order events/history
 */
router.get("/:id/events", async (req, res, next) => {
  try {
    const events = await orderService.getOrderEvents(req.params.id);
    res.json({
      success: true,
      data: events,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
