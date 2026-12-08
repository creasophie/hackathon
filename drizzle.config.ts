import { defineConfig } from "drizzle-kit";
import { loadEnvConfig } from "@next/env";

// Load as "development" so .env.development.local (local database) wins over .env.local (production).
// To target another database on purpose, export DATABASE_URL(_UNPOOLED) in the shell: real env vars always win.
loadEnvConfig(process.cwd(), true);

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL! },
});
