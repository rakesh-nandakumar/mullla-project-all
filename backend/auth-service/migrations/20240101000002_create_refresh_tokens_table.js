/**
 * Migration: Create refresh_tokens table
 */
exports.up = function (knex) {
  return knex.schema.createTable("refresh_tokens", (table) => {
    table.increments("id").primary();
    table.integer("admin_id").unsigned().notNullable();
    table.string("token", 500).notNullable();
    table.timestamp("expires_at").notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());

    table
      .foreign("admin_id")
      .references("id")
      .inTable("admins")
      .onDelete("CASCADE");
    table.index("admin_id");
    table.index("expires_at");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("refresh_tokens");
};
