/**
 * Migration: Create outbox table for reliable event publishing
 */
exports.up = function(knex) {
  return knex.schema.createTable('outbox', (table) => {
    table.increments('id').primary();
    table.string('aggregate_type', 50).notNullable();
    table.string('aggregate_id', 50).notNullable();
    table.string('event_type', 50).notNullable();
    table.json('payload').notNullable();
    table.boolean('published').defaultTo(false);
    table.timestamp('published_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    table.index('published');
    table.index('created_at');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('outbox');
};
