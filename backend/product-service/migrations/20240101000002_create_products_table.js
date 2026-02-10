/**
 * Migration: Create products table
 */
exports.up = function (knex) {
  return knex.schema.createTable("products", (table) => {
    table.string("id", 50).primary();
    table.string("name", 255).notNullable();
    table.text("description");
    table.decimal("price", 10, 2).notNullable();
    table.decimal("compare_at_price", 10, 2);
    table.decimal("cost_price", 10, 2);
    table.string("category", 50);
    table.json("images");
    table.boolean("featured").defaultTo(false);
    table.boolean("enabled").defaultTo(true);
    table.integer("stock").defaultTo(0);
    table.integer("low_stock_threshold").defaultTo(5);
    table.string("sku", 100).unique();
    table.string("barcode", 100);
    table.decimal("weight", 10, 2);
    table.json("dimensions");
    table.json("tags");
    table.json("metadata");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());

    table
      .foreign("category")
      .references("id")
      .inTable("categories")
      .onDelete("SET NULL");
    table.index("category");
    table.index("featured");
    table.index("enabled");
    table.index("sku");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("products");
};
