/**
 * LOCAL DEMO DATA ONLY: `npm run db:seed:demo` (add `--remove` to delete it again).
 * Fills a local database with fictional people (emails end in @demo.invalid) so the
 * community map, themes and Lab can be tried out. Refuses to run against anything but localhost.
 */
import { randomBytes, scryptSync } from "node:crypto";
import { like } from "drizzle-orm";
import { db, pool, schema } from "./db";
import { DISCIPLINES, PARTICIPATION_ROLES, type Discipline, type ParticipationRole } from "../../src/lib/taxonomy";

const url = new URL(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "postgres://none");
if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
  console.error(`Refusing to touch ${url.hostname}: demo data is for a local database only.`);
  process.exit(1);
}

const FIRST = ["Amara", "Jonas", "Lea", "Tariq", "Sofia", "Daan", "Mei", "Yusuf", "Noor", "Pieter", "Ines", "Kofi", "Hana", "Lucas", "Zara", "Ruben", "Elif", "Mateo", "Saskia", "Omar", "Freya", "Bram", "Aiko", "Nadia"];
const ORGS = [null, "Mediation lab", "Impact fund", "University", "Design studio", null, "NGO", "Startup", null, "Municipality"];

function pick<T>(arr: readonly T[], n: number, seed: number): T[] {
  const out: T[] = [];
  for (let i = 0; out.length < n && i < arr.length * 3; i++) {
    const v = arr[(seed * 7 + i * 5) % arr.length];
    if (!out.includes(v)) out.push(v);
  }
  return out;
}

async function remove() {
  await db.delete(schema.users).where(like(schema.users.email, "%@demo.invalid"));
  console.log("Removed demo people (their themes, comments and votes follow the usual cascade rules).");
}

async function main() {
  if (process.argv.includes("--remove")) return remove();
  // Same format as src/lib/password.ts (which is server-only and can't be imported here).
  const salt = randomBytes(16);
  const passwordHash = `scrypt$${salt.toString("base64")}$${scryptSync("demo-password-123", salt, 64).toString("base64")}`;
  let n = 0;
  for (const [i, first] of FIRST.entries()) {
    const email = `${first.toLowerCase()}@demo.invalid`;
    const roles = pick(PARTICIPATION_ROLES, 1 + (i % 3), i) as ParticipationRole[];
    const disciplines = i % 9 === 8 ? [] : (pick(DISCIPLINES, 1 + (i % 3 === 0 ? 1 : 0) + (i % 7 === 0 ? 1 : 0), i * 3) as Discipline[]);
    const inserted = await db
      .insert(schema.users)
      .values({
        email,
        name: `${first} Demo`,
        handle: `demo-${first.toLowerCase()}`,
        passwordHash,
        avatarSeed: randomBytes(8).toString("hex"),
        participationRoles: roles,
        disciplines,
        organisation: ORGS[i % ORGS.length],
        offer: i % 2 ? "Happy to share what I know and help a group get started." : null,
      })
      .onConflictDoNothing()
      .returning({ id: schema.users.id });
    n += inserted.length;
  }
  console.log(`Added ${n} demo people (password: demo-password-123).`);
}

main()
  .then(() => pool.end())
  .catch(async (e) => {
    console.error(e);
    await pool.end();
    process.exit(1);
  });
