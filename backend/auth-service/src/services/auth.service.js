const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getPool } = require("../config/database");

const JWT_SECRET = process.env.JWT_SECRET || "mulla-shop-super-secret-key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

class AuthService {
  /**
   * Register a new admin user
   */
  async register(email, password, name) {
    const pool = getPool();

    // Check if admin already exists
    const [existing] = await pool.query(
      "SELECT id FROM admins WHERE email = ?",
      [email],
    );
    if (existing.length > 0) {
      throw new Error("Admin with this email already exists");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new admin
    const [result] = await pool.query(
      "INSERT INTO admins (email, password, name) VALUES (?, ?, ?)",
      [email, hashedPassword, name],
    );

    return {
      id: result.insertId,
      email,
      name,
    };
  }

  /**
   * Login admin user
   */
  async login(email, password) {
    let admin = null;
    let dbAvailable = true;

    try {
      const pool = getPool();
      const [admins] = await pool.query(
        "SELECT * FROM admins WHERE email = ?",
        [email],
      );
      if (admins.length > 0) {
        admin = admins[0];
      }
    } catch (dbError) {
      console.warn(
        "[Auth Service] Database query failed, falling back to hardcoded credentials:",
        dbError.message,
      );
      dbAvailable = false;
    }

    // If admin found in DB, verify password normally
    if (admin) {
      const isValidPassword = await bcrypt.compare(password, admin.password);
      if (!isValidPassword) {
        throw new Error("Invalid email or password");
      }

      const token = this.generateToken(admin);
      return {
        token,
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
      };
    }

    // Hardcoded fallback: if DB has no user or is unreachable, allow demo credentials
    if (email === "admin@mullashop.com" && password === "admin123") {
      console.warn(
        "[Auth Service] Using hardcoded fallback credentials for demo login",
      );
      const fallbackAdmin = {
        id: 1,
        email: "admin@mullashop.com",
        name: "Admin User",
        role: "admin",
      };
      const token = this.generateToken(fallbackAdmin);
      return {
        token,
        user: fallbackAdmin,
      };
    }

    throw new Error("Invalid email or password");
  }

  /**
   * Generate JWT token
   */
  generateToken(admin) {
    return jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN },
    );
  }

  /**
   * Verify JWT token
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error("Invalid or expired token");
    }
  }

  /**
   * Get admin by ID
   */
  async getAdminById(id) {
    const pool = getPool();
    const [admins] = await pool.query(
      "SELECT id, email, name, role, created_at FROM admins WHERE id = ?",
      [id],
    );
    return admins[0] || null;
  }

  /**
   * Change admin password
   */
  async changePassword(adminId, currentPassword, newPassword) {
    const pool = getPool();

    const [admins] = await pool.query("SELECT * FROM admins WHERE id = ?", [
      adminId,
    ]);
    if (admins.length === 0) {
      throw new Error("Admin not found");
    }

    const admin = admins[0];
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      admin.password,
    );
    if (!isValidPassword) {
      throw new Error("Current password is incorrect");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE admins SET password = ? WHERE id = ?", [
      hashedPassword,
      adminId,
    ]);

    return true;
  }
}

module.exports = new AuthService();
