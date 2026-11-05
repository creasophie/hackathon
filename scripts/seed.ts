/**
 * Idempotent seed: `npm run db:seed`. Each module adds its own
 * scripts/seed/<area>.ts exporting an async function, and registers it below.
 * Every seed function must be safe to run repeatedly (check-before-insert or onConflictDoNothing).
 */
import { pool } from "./seed/db";
import { seedCore } from "./seed/core";

const steps: [string, () => Promise<void>][] = [
  ["core", seedCore],
  // AGENTS: register your seed step here, e.g. ["organise", seedOrganise],
];

async function main() {
  for (const [name, fn] of steps) {
    process.stdout.write(`seeding ${name}… `);
    await fn();
    console.log("ok");
  }
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
