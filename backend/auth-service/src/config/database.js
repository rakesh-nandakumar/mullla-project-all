const mysql = require("mysql2/promise");

let pool;

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "mulla_shop_auth",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

/**
 * Get database connection pool
 */
function getPool() {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

/**
 * Initialize database and create tables
 */
async function initDatabase() {
  try {
    // First connect without database to create it if needed
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`,
    );
    await connection.end();

    // Now connect to the database and create tables
    const db = getPool();

    // Create admins table
    await db.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create refresh_tokens table
    await db.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        token VARCHAR(500) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
      )
    `);

    // Auto-seed default admin user on startup (always refresh password hash)
    try {
      const bcrypt = require("bcryptjs");
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await db.query(
        `INSERT INTO admins (email, password, name, role) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE password = VALUES(password)`,
        ["admin@mullashop.com", hashedPassword, "Admin User", "admin"],
      );
      console.log(
        "[Auth Service] Default admin user ensured: admin@mullashop.com / admin123",
      );
    } catch (seedError) {
      console.warn(
        "[Auth Service] Could not seed default admin:",
        seedError.message,
      );
    }

    console.log("[Auth Service] Database initialized successfully");
    return db;
  } catch (error) {
    console.error("[Auth Service] Database initialization error:", error);
    throw error;
  }
}

/**
 * Close database connection
 */
async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  getPool,
  initDatabase,
  closeDatabase,
};
