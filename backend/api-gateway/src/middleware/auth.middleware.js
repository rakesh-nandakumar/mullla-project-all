const axios = require("axios");

const AUTH_SERVICE_URL =
  process.env.AUTH_SERVICE_URL || "http://localhost:3001";

/**
 * Authentication middleware - requires valid JWT token
 */
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const token = authHeader.substring(7);

    // Verify token with auth service
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, {
      token,
    });

    if (!response.data.valid) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    req.admin = response.data.data;
    next();
  } catch (error) {
    console.error("[API Gateway] Auth verification error:", error.message);

    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }

    res.status(503).json({
      success: false,
      message: "Authentication service unavailable",
    });
  }
}

/**
 * Optional authentication middleware - attaches admin if token present
 */
async function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }

    const token = authHeader.substring(7);

    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/auth/verify`, {
        token,
      });

      if (response.data.valid) {
        req.admin = response.data.data;
      }
    } catch (error) {
      // Token invalid, but continue without auth
      console.log("[API Gateway] Optional auth failed, continuing as guest");
    }

    next();
  } catch (error) {
    next();
  }
}

module.exports = { authMiddleware, optionalAuthMiddleware };
