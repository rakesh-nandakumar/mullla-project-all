/**
 * Migration Runner
 * Run with: node migrations/run.js
 */
const knex = require("knex");
const config = require("../knexfile");

const environment = process.env.NODE_ENV || "development";
const db = knex(config[environment]);

async function runMigrations() {
  console.log(`Running migrations for ${environment} environment...`);

  try {
    // Run pending migrations
    const [batch, log] = await db.migrate.latest();

    if (log.length === 0) {
      console.log("Already up to date");
    } else {
      console.log(`Batch ${batch} run: ${log.length} migrations`);
      log.forEach((migration) => {
        console.log(`  - ${migration}`);
      });
    }

    // Show migration status
    const [completed, pending] = await db.migrate.list();
    console.log(`\nMigration status:`);
    console.log(`  Completed: ${completed.length}`);
    console.log(`  Pending: ${pending.length}`);

    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

runMigrations();
