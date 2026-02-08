/**
 * Migration: Create admins table
 */
exports.up = function (knex) {
  return knex.schema.createTable("admins", (table) => {
    table.increments("id").primary();
    table.string("email", 255).unique().notNullable();
    table.string("password", 255).notNullable();
    table.string("name", 255).notNullable();
    table.enum("role", ["admin", "super_admin"]).defaultTo("admin");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());

    table.index("email");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("admins");
};
