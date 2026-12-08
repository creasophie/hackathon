import { chromium } from "playwright";
import pg from "pg"; import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(fs.existsSync(".env.development.local") ? ".env.development.local" : ".env.local","utf8").split("\n").filter(l=>l.includes("=")).map(l=>{const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,"")]}));
const base = process.env.BASE ?? "http://localhost:3000"; const s = Date.now();
const b = await chromium.launch();
async function register(name, email) {
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(base + "/join");
  await p.getByLabel("Name").first().fill(name); await p.getByLabel("Email").first().fill(email);
  await p.locator("input[type=password]").first().fill("roles-test-123");
  await p.locator('label:has-text("organiser")').first().click();
  await p.locator("form button[type=submit]").last().click(); await p.waitForURL(/\/me/);
  return p;
}
const admin = await register("Roles Admin", `roles.admin+${s}@example.com`);
const member = await register("Roles Member", `roles.member+${s}@example.com`);
const c = new pg.Client({ connectionString: env.DATABASE_URL_UNPOOLED }); await c.connect();
await c.query("update users set platform_role='admin' where email=$1", [`roles.admin+${s}@example.com`]);
const { rows: [m] } = await c.query("select handle from users where email=$1", [`roles.member+${s}@example.com`]);
await admin.goto(`${base}/people/${m.handle}`);
await admin.locator("#role").selectOption("steward");
await admin.getByRole("button", { name: "Save role" }).click();
await admin.waitForTimeout(2500);
const { rows: [r] } = await c.query("select platform_role from users where handle=$1", [m.handle]);
console.log("role after admin change:", r.platform_role);
await member.goto(`${base}/people/${m.handle}`);
console.log("member sees role control on own profile:", await member.locator("#role").count());
await c.end(); await b.close();
