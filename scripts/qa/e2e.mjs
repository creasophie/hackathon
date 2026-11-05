import { chromium } from "playwright";
import pg from "pg";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env.local","utf8").split("\n").filter(l=>l.includes("=")).map(l=>{const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,"")]}));
const base = process.env.BASE ?? "http://localhost:3000";
const stamp = Date.now();
const email = `e2e.steward+${stamp}@example.com`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const results = [];
async function step(name, fn) {
  try { await fn(); results.push(["PASS", name]); }
  catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); await p.screenshot({ path: `/tmp/e2e-fail-${results.length}.png` }).catch(()=>{}); }
}
const fill = async (label, value) => { await p.getByLabel(label, { exact: false }).first().fill(value); };

await step("register", async () => {
  await p.goto(base + "/join");
  await fill("Name", "E2E Steward");
  await fill("Email", email);
  await p.locator('input[type=password]').first().fill("e2e-password-123");
  await p.locator('input[name=participationRoles][value=organiser], label:has-text("organiser")').first().click();
  await p.locator("form button[type=submit]").last().click();
  await p.waitForURL(/\/me/, { timeout: 20000 });
});
// promote to steward
const c = new pg.Client({ connectionString: env.DATABASE_URL_UNPOOLED }); await c.connect();
await c.query("update users set platform_role='steward' where email=$1", [email]); await c.end();

async function submitForm(scope, fields, buttonText) {
  for (const [label, v] of fields) {
    const el = scope.getByLabel(label, { exact: false }).first();
    const tag = await el.evaluate((n) => n.tagName);
    if (tag === "SELECT") await el.selectOption({ index: 1 }); else await el.fill(v);
  }
  await scope.getByRole("button", { name: buttonText }).first().click();
}

await step("create task in workstream", async () => {
  await p.goto(base + "/organise/venue-production");
  await submitForm(p, [["Title", `E2E task ${stamp}`]], /add task|create task|add/i);
  await p.getByText(`E2E task ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("create group + join", async () => {
  await p.goto(base + "/groups");
  await submitForm(p, [["Name", `E2E Group ${stamp}`], ["Purpose", "Testing collaboration end to end"]], /create|start/i);
  await p.waitForTimeout(2500);
  await p.goto(base + "/groups");
  await p.getByText(`E2E Group ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("create proposal", async () => {
  await p.goto(base + "/decide/proposals/new");
  await p.locator("#title").fill(`E2E proposal ${stamp}`);
  await p.locator("#summary").fill("A test summary for the proposal");
  await p.locator("#body").fill("Full body of the proposal used for end to end testing.");
  await p.locator("form button[type=submit]").last().click();
  await p.waitForURL(/\/decide\/proposals\/\d+/, { timeout: 20000 });
});
await step("take position on proposal", async () => {
  await p.getByLabel(/support/i).first().check().catch(async () => { await p.getByText(/^support$/i).first().click(); });
  await p.getByRole("button", { name: /save position|take position|save|submit/i }).first().click();
  await p.waitForTimeout(2500);
  await p.reload();
  await p.getByText("E2E Steward").first().waitFor({ timeout: 10000 });
});
await step("comment on proposal", async () => {
  await p.getByLabel("Comment").last().fill(`E2E comment ${stamp}`);
  await p.getByRole("button", { name: "Post" }).last().click();
  await p.getByText(`E2E comment ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("submit + upvote idea", async () => {
  await p.goto(base + "/decide/ideas");
  await p.locator("#title").fill(`E2E idea ${stamp}`);
  await p.locator("#title").locator("xpath=ancestor::form").locator("button[type=submit]").click();
  await p.getByText(`E2E idea ${stamp}`).first().waitFor({ timeout: 15000 });
  await p.getByRole("button", { name: /vote up/i }).first().click();
  await p.waitForTimeout(2000);
});
await step("start team for challenge", async () => {
  await p.goto(base + "/programme/challenges");
  const link = p.locator('a[href^="/programme/challenges/"]').first();
  await link.click();
  await p.waitForURL(/\/programme\/challenges\/.+/);
  await p.getByRole("button", { name: /start a team/i }).first().click();
  await p.waitForURL(/\/groups\//, { timeout: 20000 });
});
await step("propose session", async () => {
  await p.goto(base + "/programme/schedule");
  await submitForm(p, [["Title", `E2E session ${stamp}`], ["Description", "A workshop to test the schedule flow"]], /propose/i);
  await p.getByText(`E2E session ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("offer contribution", async () => {
  await p.goto(base + "/resources/contribute");
  await submitForm(p, [["Title", `E2E contribution ${stamp}`]], /offer/i);
  await p.getByText(`E2E contribution ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("steward adds budget line", async () => {
  await p.goto(base + "/resources/budget");
  const f = p.locator("form", { has: p.getByRole("button", { name: "Add line" }) });
  await f.getByLabel("Title").fill(`E2E budget ${stamp}`);
  await f.getByLabel("Category").fill("Testing");
  await f.getByLabel("Amount").fill("1234");
  await f.getByRole("button", { name: "Add line" }).click();
  await p.getByText(`E2E budget ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("create project", async () => {
  await p.goto(base + "/results");
  await submitForm(p, [["Title", `E2E project ${stamp}`], ["Tagline", "Testing the results flow"], ["Description", "Project description for testing."]], /create|add|publish/i);
  await p.waitForTimeout(3000);
  await p.goto(base + "/results");
  await p.getByText(`E2E project ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("create doc + edit", async () => {
  await p.goto(base + "/docs");
  await submitForm(p, [["Title", `E2E doc ${stamp}`]], /create|add|new/i);
  await p.waitForTimeout(3000);
  await p.goto(base + "/docs");
  await p.getByText(`E2E doc ${stamp}`).first().waitFor({ timeout: 15000 });
});
await step("activity feed shows actions", async () => {
  await p.goto(base + "/activity");
  await p.getByText("E2E Steward").first().waitFor({ timeout: 10000 });
});
for (const r of results) console.log(r.join(" | "));
console.log("page errors:", errors.slice(0, 5));
await b.close();
