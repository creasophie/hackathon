// Standalone DB connection for scripts (no "server-only").
import { loadEnvConfig } from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../src/db/schema";

// Load as "development" so .env.development.local (local database) wins over .env.local (production).
// To target another database on purpose, export DATABASE_URL(_UNPOOLED) in the shell: real env vars always win.
loadEnvConfig(process.cwd(), true);

export const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
export { schema };
