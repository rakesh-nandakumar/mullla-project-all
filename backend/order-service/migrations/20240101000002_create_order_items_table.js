/**
 * Migration: Create order_items table
 */
exports.up = function (knex) {
  return knex.schema.createTable("order_items", (table) => {
    table.increments("id").primary();
    table.string("order_id", 50).notNullable();
    table.string("product_id", 50).notNullable();
    table.string("product_name", 255).notNullable();
    table.string("product_sku", 100);
    table.integer("quantity").notNullable();
    table.decimal("unit_price", 10, 2).notNullable();
    table.decimal("total_price", 10, 2).notNullable();
    table.json("metadata");
    table.timestamp("created_at").defaultTo(knex.fn.now());

    table
      .foreign("order_id")
      .references("id")
      .inTable("orders")
      .onDelete("CASCADE");
    table.index("order_id");
    table.index("product_id");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("order_items");
};
