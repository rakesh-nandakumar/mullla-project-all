const express = require("express");
const { body, validationResult } = require("express-validator");
const authService = require("../services/auth.service");
const { authMiddleware } = require("../middleware/auth.middleware");

const router = express.Router();

/**
 * @route POST /api/auth/register
 * @desc Register a new admin
 */
router.post(
  "/register",
  [
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
    body("name").notEmpty().withMessage("Name is required"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password, name } = req.body;
      const admin = await authService.register(email, password, name);

      res.status(201).json({
        success: true,
        message: "Admin registered successfully",
        data: admin,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @route POST /api/auth/login
 * @desc Login admin
 */
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please provide a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password } = req.body;
      const result = await authService.login(email, password);

      res.json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message,
      });
    }
  },
);

/**
 * @route GET /api/auth/me
 * @desc Get current admin profile
 */
router.get("/me", authMiddleware, async (req, res, next) => {
  try {
    const admin = await authService.getAdminById(req.admin.id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    res.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route POST /api/auth/verify
 * @desc Verify JWT token (used by API Gateway)
 */
router.post("/verify", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token is required",
      });
    }

    const decoded = authService.verifyToken(token);
    res.json({
      success: true,
      valid: true,
      data: decoded,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      valid: false,
      message: error.message,
    });
  }
});

/**
 * @route POST /api/auth/change-password
 * @desc Change admin password
 */
router.post(
  "/change-password",
  authMiddleware,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("New password must be at least 6 characters"),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(
        req.admin.id,
        currentPassword,
        newPassword,
      );

      res.json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  },
);

module.exports = router;
