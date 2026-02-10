/**
 * Migration: Create inventory_log table
 */
exports.up = function (knex) {
  return knex.schema.createTable("inventory_log", (table) => {
    table.increments("id").primary();
    table.string("product_id", 50).notNullable();
    table.integer("quantity_change").notNullable();
    table.string("reason", 50).notNullable();
    table.string("reference_id", 50);
    table.text("notes");
    table.timestamp("created_at").defaultTo(knex.fn.now());

    table
      .foreign("product_id")
      .references("id")
      .inTable("products")
      .onDelete("CASCADE");
    table.index("product_id");
    table.index("created_at");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("inventory_log");
};
