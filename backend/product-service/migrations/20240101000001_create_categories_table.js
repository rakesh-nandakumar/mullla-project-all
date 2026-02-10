/**
 * Migration: Create categories table
 */
exports.up = function (knex) {
  return knex.schema.createTable("categories", (table) => {
    table.string("id", 50).primary();
    table.string("name", 100).notNullable();
    table.text("description");
    table.string("image", 500);
    table.string("parent_id", 50);
    table.integer("sort_order").defaultTo(0);
    table.boolean("enabled").defaultTo(true);
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());

    table
      .foreign("parent_id")
      .references("id")
      .inTable("categories")
      .onDelete("SET NULL");
    table.index("parent_id");
    table.index("enabled");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("categories");
};
