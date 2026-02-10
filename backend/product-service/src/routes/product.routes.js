const express = require("express");
const { body, query, validationResult } = require("express-validator");
const productService = require("../services/product.service");

const router = express.Router();

/**
 * @route GET /api/products
 * @desc Get all products with optional filters
 */
router.get("/", async (req, res, next) => {
  try {
    const filters = {
      category: req.query.category,
      featured:
        req.query.featured === "true"
          ? true
          : req.query.featured === "false"
            ? false
            : undefined,
      enabled:
        req.query.enabled === "true"
          ? true
          : req.query.enabled === "false"
            ? false
            : undefined,
      search: req.query.search,
      limit: req.query.limit,
    };

    const products = await productService.getAllProducts(filters);
    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route GET /api/products/:id
 * @desc Get a product by ID
 */
router.get("/:id", async (req, res, next) => {
  try {
    const product = await productService.getProductById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route POST /api/products
 * @desc Create a new product
 */
router.post(
  "/",
  [
    body("id").notEmpty().withMessage("Product ID is required"),
    body("name").notEmpty().withMessage("Name is required"),
    body("price")
      .isFloat({ min: 0 })
      .withMessage("Price must be a positive number"),
    body("category").notEmpty().withMessage("Category is required"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const product = await productService.createProduct(req.body);
      res.status(201).json({
        success: true,
        message: "Product created successfully",
        data: product,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @route PUT /api/products/:id
 * @desc Update a product
 */
router.put("/:id", async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route DELETE /api/products/:id
 * @desc Delete a product
 */
router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await productService.deleteProduct(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route PATCH /api/products/:id/stock
 * @desc Update product stock
 */
router.patch(
  "/:id/stock",
  [
    body("quantity")
      .isInt({ min: 0 })
      .withMessage("Quantity must be a non-negative integer"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const product = await productService.updateStock(
        req.params.id,
        req.body.quantity,
      );

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      res.json({
        success: true,
        message: "Stock updated successfully",
        data: product,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @route POST /api/products/check-stock
 * @desc Check stock availability for multiple products
 */
router.post("/check-stock", async (req, res, next) => {
  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: "Items array is required",
      });
    }

    const results = await productService.checkStock(items);
    const allSufficient = results.every((r) => r.sufficient);

    res.json({
      success: true,
      available: allSufficient,
      data: results,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route POST /api/products/decrease-stock
 * @desc Decrease stock for ordered items (atomic — all or nothing)
 */
router.post("/decrease-stock", async (req, res, next) => {
  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: "Items array is required",
      });
    }

    const results = [];
    for (const item of items) {
      const product = await productService.decreaseStock(
        item.productId,
        item.quantity,
      );
      results.push(product);
    }

    res.json({
      success: true,
      message: "Stock decreased successfully",
      data: results,
    });
  } catch (error) {
    // If any item fails, return 400 so the caller (order-service) can rollback
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;
