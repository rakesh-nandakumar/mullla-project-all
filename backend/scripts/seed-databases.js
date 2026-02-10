/**
 * Database Seeding Script
 * Populates databases with sample data
 */

const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
};

const DATABASES = {
  auth: "mulla_shop_auth",
  products: "mulla_shop_products",
  orders: "mulla_shop_orders",
};

// Sample data
const categories = [
  {
    id: "cat-001",
    name: "All",
    slug: "all",
    description: "Browse our complete collection",
  },
  {
    id: "cat-002",
    name: "Clothing",
    slug: "clothing",
    description: "Timeless wardrobe essentials",
  },
  {
    id: "cat-003",
    name: "Accessories",
    slug: "accessories",
    description: "Refined finishing touches",
  },
  {
    id: "cat-004",
    name: "Bags",
    slug: "bags",
    description: "Leather goods and carry-alls",
  },
  {
    id: "cat-005",
    name: "Home",
    slug: "home",
    description: "Curated objects for living",
  },
];

const products = [
  {
    id: "prod-001",
    name: "Artisan Leather Tote",
    description:
      "Hand-crafted from premium full-grain leather, this spacious tote combines timeless elegance with everyday functionality.",
    price: 289.0,
    category: "bags",
    images: ["/placeholder.svg"],
    featured: true,
    enabled: true,
    stock: 15,
  },
  {
    id: "prod-002",
    name: "Minimalist Watch - Rose Gold",
    description:
      "Swiss movement with sapphire crystal glass. The rose gold case pairs beautifully with the genuine Italian leather strap.",
    price: 425.0,
    category: "accessories",
    images: ["/placeholder.svg"],
    featured: true,
    enabled: true,
    stock: 8,
  },
  {
    id: "prod-003",
    name: "Cashmere Blend Scarf",
    description:
      "Luxuriously soft cashmere-silk blend in a versatile neutral tone.",
    price: 175.0,
    category: "accessories",
    images: ["/placeholder.svg"],
    featured: true,
    enabled: true,
    stock: 22,
  },
  {
    id: "prod-004",
    name: "Structured Wool Blazer",
    description: "Tailored from Italian wool with a modern slim fit.",
    price: 595.0,
    category: "clothing",
    images: ["/placeholder.svg"],
    featured: true,
    enabled: true,
    stock: 6,
  },
  {
    id: "prod-005",
    name: "Ceramic Pour-Over Set",
    description: "Handmade ceramic dripper and carafe set.",
    price: 89.0,
    category: "home",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 30,
  },
  {
    id: "prod-006",
    name: "Leather Card Wallet",
    description:
      "Slim profile card holder crafted from vegetable-tanned leather.",
    price: 75.0,
    category: "accessories",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 45,
  },
  {
    id: "prod-007",
    name: "Linen Blend Shirt",
    description: "Relaxed fit shirt in a breathable linen-cotton blend.",
    price: 145.0,
    category: "clothing",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 18,
  },
  {
    id: "prod-008",
    name: "Hand-Thrown Vase",
    description: "Each piece is unique, shaped by hand on the potters wheel.",
    price: 120.0,
    category: "home",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 12,
  },
  {
    id: "prod-009",
    name: "Weekend Duffle Bag",
    description: "Waxed canvas body with leather trim and brass fittings.",
    price: 345.0,
    category: "bags",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 9,
  },
  {
    id: "prod-010",
    name: "Silk Pocket Square",
    description: "Hand-rolled edges on pure Italian silk.",
    price: 65.0,
    category: "accessories",
    images: ["/placeholder.svg"],
    featured: false,
    enabled: true,
    stock: 35,
  },
];

const sampleOrders = [
  {
    id: "ord-001",
    order_number: "ORD-2024-001",
    customer_name: "Sarah Mitchell",
    customer_email: "sarah.mitchell@email.com",
    customer_phone: "+1 555 123 4567",
    shipping_street: "123 Oak Street",
    shipping_city: "Brooklyn",
    shipping_state: "NY",
    shipping_zip: "11201",
    shipping_country: "United States",
    billing_street: "123 Oak Street",
    billing_city: "Brooklyn",
    billing_state: "NY",
    billing_zip: "11201",
    billing_country: "United States",
    subtotal: 639.0,
    shipping: 0,
    total: 639.0,
    payment_method: "cash_on_delivery",
    status: "pending",
    items: [
      {
        product_id: "prod-001",
        product_name: "Artisan Leather Tote",
        price: 289.0,
        quantity: 1,
      },
      {
        product_id: "prod-003",
        product_name: "Cashmere Blend Scarf",
        price: 175.0,
        quantity: 2,
      },
    ],
  },
  {
    id: "ord-002",
    order_number: "ORD-2024-002",
    customer_name: "James Chen",
    customer_email: "j.chen@email.com",
    customer_phone: "+1 555 987 6543",
    shipping_street: "456 Maple Avenue",
    shipping_city: "San Francisco",
    shipping_state: "CA",
    shipping_zip: "94102",
    shipping_country: "United States",
    billing_street: "456 Maple Avenue",
    billing_city: "San Francisco",
    billing_state: "CA",
    billing_zip: "94102",
    billing_country: "United States",
    subtotal: 425.0,
    shipping: 0,
    total: 425.0,
    payment_method: "cash_on_delivery",
    status: "approved",
    items: [
      {
        product_id: "prod-002",
        product_name: "Minimalist Watch - Rose Gold",
        price: 425.0,
        quantity: 1,
      },
    ],
  },
];

async function seedDatabases() {
  console.log("🌱 Starting database seeding...\n");

  try {
    const connection = await mysql.createConnection(DB_CONFIG);

    // Seed Auth DB
    console.log("🔐 Seeding Auth database...");
    await connection.query(`USE ${DATABASES.auth}`);

    // Create default admin user (ON DUPLICATE KEY UPDATE ensures password is always correct)
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await connection.query(
      `INSERT INTO admins (email, password, name, role) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password = VALUES(password), name = VALUES(name)`,
      ["admin@mullashop.com", hashedPassword, "Admin User", "admin"],
    );
    console.log("   ✅ Default admin created: admin@mullashop.com / admin123");

    // Seed Products DB
    console.log("📦 Seeding Products database...");
    await connection.query(`USE ${DATABASES.products}`);

    // Insert categories
    for (const category of categories) {
      await connection.query(
        `INSERT IGNORE INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)`,
        [category.id, category.name, category.slug, category.description],
      );
    }
    console.log(`   ✅ ${categories.length} categories added`);

    // Insert products
    for (const product of products) {
      await connection.query(
        `INSERT IGNORE INTO products (id, name, description, price, category, images, featured, enabled, stock) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.id,
          product.name,
          product.description,
          product.price,
          product.category,
          JSON.stringify(product.images),
          product.featured,
          product.enabled,
          product.stock,
        ],
      );
    }
    console.log(`   ✅ ${products.length} products added`);

    // Seed Orders DB
    console.log("📋 Seeding Orders database...");
    await connection.query(`USE ${DATABASES.orders}`);

    for (const order of sampleOrders) {
      // Insert order
      await connection.query(
        `INSERT IGNORE INTO orders (
          id, order_number, customer_name, customer_email, customer_phone,
          shipping_street, shipping_city, shipping_state, shipping_zip, shipping_country,
          billing_street, billing_city, billing_state, billing_zip, billing_country,
          subtotal, shipping, total, payment_method, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order.id,
          order.order_number,
          order.customer_name,
          order.customer_email,
          order.customer_phone,
          order.shipping_street,
          order.shipping_city,
          order.shipping_state,
          order.shipping_zip,
          order.shipping_country,
          order.billing_street,
          order.billing_city,
          order.billing_state,
          order.billing_zip,
          order.billing_country,
          order.subtotal,
          order.shipping,
          order.total,
          order.payment_method,
          order.status,
        ],
      );

      // Insert order items
      for (const item of order.items) {
        await connection.query(
          `INSERT IGNORE INTO order_items (order_id, product_id, product_name, price, quantity) 
           VALUES (?, ?, ?, ?, ?)`,
          [
            order.id,
            item.product_id,
            item.product_name,
            item.price,
            item.quantity,
          ],
        );
      }
    }
    console.log(`   ✅ ${sampleOrders.length} sample orders added`);

    await connection.end();

    console.log("\n✅ Database seeding completed successfully!");
    console.log('\n📝 You can now start the services with "npm run dev"\n');
  } catch (error) {
    console.error("❌ Database seeding failed:", error.message);
    console.error('\n💡 Make sure you ran "npm run db:init" first');
    process.exit(1);
  }
}

seedDatabases();
