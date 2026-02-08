/**
 * Migration: Create audit_log table
 */
exports.up = function (knex) {
  return knex.schema.createTable("audit_log", (table) => {
    table.increments("id").primary();
    table.integer("admin_id").unsigned();
    table.string("action", 50).notNullable();
    table.string("resource", 100);
    table.string("ip_address", 45);
    table.text("user_agent");
    table.json("details");
    table.timestamp("created_at").defaultTo(knex.fn.now());

    table
      .foreign("admin_id")
      .references("id")
      .inTable("admins")
      .onDelete("SET NULL");
    table.index("admin_id");
    table.index("action");
    table.index("created_at");
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists("audit_log");
};
