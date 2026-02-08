const mysql = require("mysql2/promise");

const dbConfig = {
  host: "localhost",
  port: 3306,
  user: "root",
  password: "",
  database: "mulla_shop_auth",
};

async function updateAdmin() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);

    // The bcrypt hash for 'admin123'
    const passwordHash =
      "$2b$10$J1nC7Lye3UWy2qCfMjE8QuvqV3hGnRSd8ZKuWf3BKrt32tL38h4iO";

    // Insert or update admin user
    const [result] = await connection.query(
      `INSERT INTO admins (email, password, name, role) 
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password = VALUES(password), name = VALUES(name)`,
      ["admin@mullashop.com", passwordHash, "Admin User", "admin"],
    );

    console.log("✓ Admin user updated successfully");

    // Verify the update
    const [rows] = await connection.query(
      "SELECT id, email, name, role, LEFT(password, 30) as password_preview FROM admins WHERE email = ?",
      ["admin@mullashop.com"],
    );

    console.log("\nCurrent admin user:");
    console.log(rows[0]);
  } catch (error) {
    console.error("Error updating admin:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

updateAdmin();
