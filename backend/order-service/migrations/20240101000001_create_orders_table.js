/**
 * Migration: Create orders table
 */
exports.up = function (knex) {
  return knex.schema.createTable("orders", (table) => {
    table.string("id", 50).primary();
    table.string("order_number", 20).unique().notNullable();
    table
      .enum("status", [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ])
      .defaultTo("pending");
    table.string("customer_name", 255).notNullable();
    table.string("customer_email", 255).notNullable();
    table.string("customer_phone", 50);
    table.json("shipping_address").notNullable();
    table.json("billing_address").notNullable();
    table.decimal("subtotal", 10, 2).notNullable();
    table.decimal("tax", 10, 2).defaultTo(0);
    table.decimal("shipping_cost", 10, 2).defaultTo(0);
    table.decimal("discount", 10, 2).defaultTo(0);
    table.decimal("total", 10, 2).notNullable();
    table.string("payment_method", 50).notNullable();
    table
      .enum("payment_status", ["pending", "paid", "failed", "refunded"])
      .defaultTo("pending");
    table.string("payment_id", 255);
    table.text("notes");
    table.json("metadata");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());

    table.index("order_number");
    table.index("status");
    table.index("customer_email");
    table.index("created_at");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("orders");
};
