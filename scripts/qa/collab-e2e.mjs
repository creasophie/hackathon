// End-to-end test of the collaborative platform flows (December 2026 transformation).
// Runs against a LOCAL database only: BASE=http://localhost:3100 node scripts/qa/collab-e2e.mjs
// Creates an organiser directly in the database, then drives everything else through the UI.
import { chromium } from "playwright";
import pg from "pg";
import fs from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";

const envFile = fs.existsSync(".env.development.local") ? ".env.development.local" : ".env.local";
const env = Object.fromEntries(fs.readFileSync(envFile, "utf8").split("\n").filter((l) => l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")]; }));
const dbUrl = process.env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(dbUrl)) { console.error("Refusing: this test writes data and only runs against a local database."); process.exit(1); }
const base = process.env.BASE ?? "http://localhost:3100";
const stamp = Date.now();
const results = [];
const db = new pg.Client({ connectionString: dbUrl });
await db.connect();

// Organiser account, created directly (the very first account would otherwise become admin).
const orgEmail = `e2e.org+${stamp}@example.com`;
const salt = randomBytes(16);
const hash = `scrypt$${salt.toString("base64")}$${scryptSync("e2e-password-123", salt, 64).toString("base64")}`;
await db.query(
  `insert into users (email, password_hash, name, handle, platform_role, avatar_seed, participation_roles, disciplines) values ($1,$2,$3,$4,'steward',$5,'["organiser"]','["Technology & AI"]')`,
  [orgEmail, hash, "E2E Organiser", `e2e-org-${stamp}`, "seed"],
);

const browser = await chromium.launch();
const org = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
org.on("pageerror", (e) => errors.push(e.message));

async function step(name, fn) {
  try { await fn(); results.push(["PASS", name]); }
  catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); await org.screenshot({ path: `/tmp/collab-fail-${results.length}.png` }).catch(() => {}); }
}
const expectText = (page, text) => page.getByText(text).first().waitFor({ timeout: 15000 });

async function login(page, email) {
  await page.goto(base + "/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(email === orgEmail ? "e2e-password-123" : "invitee-pass-123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/me/, { timeout: 20000 });
}

let inviteLink = "";
const inviteeEmail = `e2e.invitee+${stamp}@example.com`;

await step("join without invitation shows invitation-only page", async () => {
  const anon = await browser.newPage();
  await anon.goto(base + "/join");
  await expectText(anon, "Join by invitation");
  if (await anon.locator("#password").count()) throw new Error("registration form shown without invitation");
  await anon.goto(base + "/join?invite=not-a-real-token-123456789012345");
  await expectText(anon, "This invitation is no longer valid");
  await anon.close();
});

await step("organiser signs in and creates a personal invitation", async () => {
  await login(org, orgEmail);
  await org.goto(base + "/people/invite");
  await org.locator("#inv-name").fill("Invited Expert");
  await org.locator("#inv-email").fill(inviteeEmail);
  await org.locator('label:has(input[name=participationRoles][value=expert])').click();
  await org.locator("#inv-note").fill("Your negotiation experience would help a lot.");
  await org.getByRole("button", { name: "Create invitation" }).click();
  const field = org.getByLabel("Invitation link");
  await field.waitFor({ timeout: 15000 });
  inviteLink = await field.inputValue();
  if (!inviteLink.includes("/join?invite=")) throw new Error("no link: " + inviteLink);
  const { rows } = await db.query("select token_hash from invitations where email=$1", [inviteeEmail]);
  if (!rows.length || inviteLink.includes(rows[0].token_hash)) throw new Error("token stored in plain text or missing");
});

const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
guest.on("pageerror", (e) => errors.push(e.message));

await step("invitation email must match", async () => {
  await guest.goto(inviteLink);
  await expectText(guest, "Welcome, Invited");
  if ((await guest.locator("#email").inputValue()) !== inviteeEmail) throw new Error("email not prefilled");
  if (!(await guest.locator('input[name=participationRoles][value=expert]').isChecked())) throw new Error("suggested role not preselected");
});

await step("invitee registers with the short form", async () => {
  await guest.locator("#password").fill("invitee-pass-123");
  await guest.locator("#organisation").fill("Mediation Lab");
  await guest.locator('label:has(input[name=disciplines][value="Peacebuilding & mediation"])').click();
  await guest.locator("#offer").fill("Twenty years of ceasefire negotiations.");
  for (const f of ["headline", "bio", "skills", "availability", "motivation"]) if (await guest.locator(`#${f}`).count()) throw new Error(`old field still present: ${f}`);
  await guest.getByRole("button", { name: "Join" }).click();
  await guest.waitForURL(/\/me\?welcome=1/, { timeout: 20000 });
  const { rows } = await db.query("select u.invited_by_id is not null as invited, i.uses from users u join invitations i on i.id=u.invitation_id where u.email=$1", [inviteeEmail]);
  if (!rows[0]?.invited || rows[0].uses !== 1) throw new Error("invitation not linked or not consumed");
});

await step("used invitation cannot be reused", async () => {
  const other = await browser.newPage();
  await other.goto(inviteLink);
  await expectText(other, "This invitation is no longer valid");
  await other.close();
});

await step("invitee appears on the community map and list", async () => {
  await guest.goto(base + "/people?discipline=Peacebuilding%20%26%20mediation#list");
  await expectText(guest, "Invited Expert");
  if (!(await guest.locator('svg[aria-label="Community map"] a[aria-label^="Invited Expert"]').count())) throw new Error("not on the constellation");
});

await step("member edits profile", async () => {
  await guest.goto(base + "/me#edit");
  await guest.locator("#offer").fill("Ceasefire negotiation and trust-building.");
  await guest.getByRole("button", { name: "Save profile" }).click();
  await expectText(guest, "Profile saved.");
});

await step("member invites: personal links only, quota of 3, enforced server-side", async () => {
  const guestId = (await db.query("select id from users where email=$1", [inviteeEmail])).rows[0].id;
  const mine = async () => (await db.query("select id, max_uses, roles, revoked_at from invitations where invited_by_id=$1 order by created_at", [guestId])).rows;
  // Capture the organiser's request for a multi-use link with a suggested role…
  await org.goto(base + "/people/invite");
  await org.locator("#inv-name").fill(`Circle link ${stamp}`);
  await org.locator('label:has(input[name=participationRoles][value=artist])').click();
  await org.locator("#inv-uses").fill("5");
  const [req] = await Promise.all([
    org.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
    org.getByRole("button", { name: "Create invitation" }).click(),
  ]);
  await org.getByLabel("Invitation link").waitFor({ timeout: 15000 }).catch((e) => { throw new Error("org link: " + e.message); });
  const body = req.postDataBuffer();
  const headers = { "next-action": req.headers()["next-action"], "content-type": req.headers()["content-type"], accept: "text/x-component" };
  // …the member's form has neither option.
  await guest.goto(base + "/people/invite");
  await expectText(guest, "3 of 3 invitations left").catch((e) => { throw new Error("quota text: " + e.message); });
  if (await guest.locator("input[name=participationRoles]").count()) throw new Error("role chips visible to member");
  if (await guest.locator("#inv-uses").count()) throw new Error("multi-use field visible to member");
  // Replayed by the member, the organiser's request yields a personal link without roles.
  await guest.request.post(req.url(), { headers, data: body });
  let rows = await mine();
  if (rows.length !== 1 || rows[0].max_uses !== 1 || rows[0].roles.length) throw new Error("member got steward options: " + JSON.stringify(rows));
  for (const n of [2, 3]) {
    await guest.goto(base + "/people/invite");
    await guest.locator("#inv-name").fill(`Friend ${n}`);
    await guest.getByRole("button", { name: "Create invitation" }).click();
    await guest.getByLabel("Invitation link").waitFor({ timeout: 15000 }).catch((e) => { throw new Error(`guest link ${n}: ` + e.message); });
  }
  await guest.goto(base + "/people/invite");
  await expectText(guest, "You have used your invitations");
  const refused = await guest.request.post(req.url(), { headers, data: body });
  if (!(await refused.text()).includes("You have used your 3 invitations")) throw new Error("fourth invitation not refused");
  if ((await mine()).length !== 3) throw new Error("quota exceeded");
});

await step("member revokes only their own invitations", async () => {
  const guestId = (await db.query("select id from users where email=$1", [inviteeEmail])).rows[0].id;
  const own = (await db.query("select id from invitations where invited_by_id=$1 and name='Friend 3'", [guestId])).rows[0].id;
  const theirs = (await db.query("select id from invitations where name=$1", [`Circle link ${stamp}`])).rows[0].id;
  await guest.goto(base + "/people/invite");
  const card = guest.locator("div", { hasText: "Friend 3" }).filter({ has: guest.getByRole("button", { name: "Revoke" }) }).last();
  const [req] = await Promise.all([
    guest.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
    card.getByRole("button", { name: "Revoke" }).click(),
  ]);
  await expectText(guest, "1 of 3 invitations left");
  if (!(await db.query("select revoked_at from invitations where id=$1", [own])).rows[0].revoked_at) throw new Error("own invitation not revoked");
  // Swap in the organiser's invitation id and replay: must not revoke it.
  const body = Buffer.from(req.postDataBuffer().toString("latin1").replace(own, theirs), "latin1");
  const headers = { "next-action": req.headers()["next-action"], "content-type": req.headers()["content-type"], accept: "text/x-component" };
  await guest.request.post(req.url(), { headers, data: body });
  if ((await db.query("select revoked_at from invitations where id=$1", [theirs])).rows[0].revoked_at) throw new Error("member revoked someone else's invitation");
});

await step("programme: draft day format and circle questions take comments", async () => {
  await guest.goto(base + "/programme");
  await expectText(guest, "A proposed day (draft)");
  await expectText(guest, "Who has ever been hacked?");
  const format = guest.locator("#format");
  await format.getByLabel("Comment").last().fill(`Add a short walk before block 2 ${stamp}`);
  await format.getByRole("button", { name: "Post" }).last().click();
  await expectText(guest, `Add a short walk before block 2 ${stamp}`);
  const circle = guest.locator("#circle");
  await circle.getByLabel("Comment").last().fill(`Who has lived in a conflict zone? ${stamp}`);
  await circle.getByRole("button", { name: "Post" }).last().click();
  await expectText(guest, `Who has lived in a conflict zone? ${stamp}`);
  const { rows } = await db.query("select target_id from comments where body like $1 and target_type='page'", [`%${stamp}`]);
  if (rows.map((r) => r.target_id).sort().join() !== "circle-questions,programme-format") throw new Error("comments not stored per section: " + JSON.stringify(rows));
});

const themeTitle = `E2E ceasefire monitoring trust ${stamp}`;
let themeUrl = "";
await step("member shares a theme in two sentences", async () => {
  await guest.goto(base + "/themes#suggest");
  await guest.locator("#st-title").fill(themeTitle);
  await guest.locator("#st-desc").fill("Monitoring missions are not trusted by either side. Could shared, verifiable data help?");
  await guest.locator("#st-disc").selectOption("Peacebuilding & mediation");
  await guest.getByRole("button", { name: "Share it" }).click();
  await expectText(guest, "It's on the list");
  await guest.goto(base + "/themes");
  await guest.getByRole("link", { name: themeTitle }).click();
  await guest.waitForURL(/\/themes\//);
  themeUrl = guest.url();
  if (await guest.getByText("Steward review").count()) throw new Error("member sees curation panel");
});

await step("member adds themselves as expert and links the theme", async () => {
  await guest.goto(base + "/experts#offer");
  await guest.locator("#me-exp").fill("Ceasefire negotiation");
  await guest.locator("#me-talk").fill("Why ceasefires fail in week two");
  await guest.getByRole("button", { name: "Add me as an expert" }).click();
  await guest.waitForURL(/\/experts\/[0-9a-f-]{36}/, { timeout: 20000 });
  await guest.locator("#theme-link").selectOption({ label: themeTitle });
  await guest.getByRole("button", { name: "Link theme" }).click();
  await guest.getByRole("link", { name: themeTitle }).first().waitFor({ timeout: 15000 });
});

await step("organiser reviews: selects theme and adds a note", async () => {
  await org.goto(themeUrl);
  await org.locator("#ct-status").selectOption("adopted");
  await org.locator("#ct-note").fill("Selected for the opening round.");
  await org.getByRole("button", { name: "Save review" }).click();
  await expectText(org, "Saved.");
  await org.reload();
  await expectText(org, "Selected for the opening round.");
  await expectText(org, "Invited Expert");
});

await step("theme cloud: colour-coded, searchable", async () => {
  await guest.goto(base + "/themes?view=cloud");
  const link = guest.getByRole("link", { name: themeTitle });
  await link.waitFor({ timeout: 15000 });
  await guest.locator("#cloud-q").fill("zzzz-no-match");
  await expectText(guest, "Nothing matches");
  await guest.locator("#cloud-q").fill("verifiable data");
  await link.waitFor({ state: "visible", timeout: 5000 });
  if ((await link.getAttribute("tabindex")) === "-1") throw new Error("matching theme dimmed");
});

const groupName = `E2E monitoring circle ${stamp}`;
await step("continue with a theme: start a group linked to it", async () => {
  await guest.goto(themeUrl);
  await guest.getByRole("link", { name: "Continue with this theme" }).click();
  await guest.waitForURL(/\/groups\?/, { timeout: 15000 });
  const themeId = (await db.query("select id from themes where title=$1", [themeTitle])).rows[0].id;
  if ((await guest.locator("#g-theme").inputValue()) !== themeId) throw new Error("theme not preselected");
  await guest.locator("#g-name").fill(groupName);
  await guest.locator("#g-purpose").fill("Take the monitoring trust problem further with the expert.");
  await guest.getByRole("button", { name: "Start group" }).click();
  await expectText(guest, "is live");
  const { rows } = await db.query("select theme_id from groups where name=$1", [groupName]);
  if (rows[0]?.theme_id !== themeId) throw new Error("group not linked to theme");
  await guest.goto(themeUrl);
  await guest.getByRole("link", { name: groupName }).waitFor({ timeout: 15000 });
  await guest.goto(base + "/groups?kind=working_group");
  await guest.getByText(`Theme: ${themeTitle}`).first().waitFor({ timeout: 15000 });
});

await step("organiser adds a scheduled session in the Collect stage", async () => {
  await org.goto(base + "/programme/schedule#propose");
  await org.locator("#p-title").fill(`E2E opening round ${stamp}`);
  await org.locator("#p-stage").selectOption("collect");
  await org.locator("#p-desc").fill("Three-minute introductions by the experts.");
  await org.locator("#p-start").fill("13:00");
  await org.locator("#p-end").fill("13:30");
  await org.getByRole("button", { name: "Add session" }).click();
  await expectText(org, "Added to the programme.");
  await org.goto(base + "/programme");
  await expectText(org, `E2E opening round ${stamp}`);
});

await step("organiser edits the funding approach in place", async () => {
  await org.goto(base + "/funding");
  await org.getByText("Edit this text (stewards)").click();
  await org.locator("#funding\\.approach-body").fill(`E2E funding approach ${stamp}. Nothing is collected here.`);
  await org.getByRole("button", { name: "Save text" }).click();
  await expectText(org, `E2E funding approach ${stamp}`);
});

await step("Lab: member creates a conversation with a transcript file", async () => {
  await guest.goto(base + "/lab/new");
  await guest.locator("#cv-title").fill(`E2E group talk ${stamp}`);
  await guest.locator("#cv-theme").selectOption({ label: themeTitle });
  await guest.locator("#cv-obj").fill("Find a way to make monitoring trusted.");
  const tmp = `/tmp/e2e-transcript-${stamp}.txt`;
  fs.writeFileSync(tmp, "Speaker 1: Nobody trusts the monitors.\n".repeat(20) + "Speaker 2: What if both sides hold the data together?\n".repeat(10));
  await guest.getByLabel("Load transcript file").setInputFiles(tmp);
  await guest.getByText(/Loaded e2e-transcript/).waitFor();
  await guest.getByRole("button", { name: "Create conversation" }).click();
  await guest.waitForURL(/\/lab\/[0-9a-f-]{36}/, { timeout: 20000 });
});

await step("Lab: prompt includes context; pasted AI answer becomes summary + 3 directions", async () => {
  const prompt = await guest.getByLabel("Prompt for your AI").inputValue();
  for (const s of [themeTitle, "Find a way to make monitoring trusted", "Ceasefire negotiation", "Nobody trusts the monitors", "at least three"]) if (!prompt.includes(s)) throw new Error("prompt misses: " + s);
  const reply = { summary: "The group explored shared monitoring data.", insights: ["Trust is the bottleneck"], challenges: ["Data ownership"], opportunities: ["Joint data trust"], questions: ["Who holds the keys?"],
    directions: [ { title: "Joint data trust", summary: "Both sides co-own monitoring data in a neutral trust.", rationale: "Speaker 2's idea." }, { title: "Open ceasefire dashboard", summary: "A public dashboard of verified incidents.", rationale: "Transparency builds trust." }, { title: "Community monitors", summary: "Train local people as monitors.", rationale: "Local legitimacy." } ] };
  await guest.locator("#own-reply").fill("Here you go:\n```json\n" + JSON.stringify(reply) + "\n```");
  await guest.getByRole("button", { name: "Import answer" }).click();
  await expectText(guest, "Imported.");
  await guest.reload();
  await expectText(guest, "The group explored shared monitoring data.");
  for (const t of ["Joint data trust", "Open ceasefire dashboard", "Community monitors"]) await guest.getByRole("heading", { name: t }).waitFor({ timeout: 10000 });
});

await step("Lab: group corrects the summary (no longer marked as AI)", async () => {
  await guest.getByText("Correct or refine").click();
  await guest.locator("#sm-sum").fill("Corrected: the group explored jointly held monitoring data.");
  await guest.getByRole("button", { name: "Save corrections" }).click();
  await expectText(guest, "Saved.");
  await guest.reload();
  await expectText(guest, "Written or corrected by the group");
});

await step("Lab: reject one, select one, develop it into a result", async () => {
  const card = (t) => guest.locator("li", { has: guest.getByRole("heading", { name: t }) });
  await card("Community monitors").getByRole("button", { name: "Reject" }).click();
  await card("Community monitors").getByText("Rejected").waitFor();
  await card("Joint data trust").getByRole("button", { name: "Select" }).click();
  await card("Joint data trust").getByRole("button", { name: /Develop into a result/ }).click();
  await guest.waitForURL(/\/results\//, { timeout: 20000 });
  await expectText(guest, "Grew from the Lab conversation");
  await expectText(guest, themeTitle);
});

await step("Results: archive filters by kind and theme", async () => {
  await guest.goto(base + "/results?kind=idea");
  await expectText(guest, "Joint data trust");
});

await step("server-side authorisation: a member replaying an organiser's request is refused", async () => {
  const themeId = (await db.query("select id from themes where title=$1", [themeTitle])).rows[0].id;
  // Capture the exact request the organiser's review form sends…
  await org.goto(themeUrl);
  await org.locator("#ct-note").fill("Captured organiser note");
  const [req] = await Promise.all([
    org.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]),
    org.getByRole("button", { name: "Save review" }).click(),
  ]);
  await expectText(org, "Saved.");
  const body = req.postDataBuffer();
  const headers = { "next-action": req.headers()["next-action"], "content-type": req.headers()["content-type"], accept: "text/x-component" };
  // …and replay it byte for byte with the member's session, after changing the note back.
  await db.query("update themes set curator_note='Before replay' where id=$1", [themeId]);
  const replay = await guest.request.post(req.url(), { headers, data: body });
  const after = (await db.query("select curator_note from themes where id=$1", [themeId])).rows[0].curator_note;
  if (after !== "Before replay") throw new Error("member replay changed the theme");
  if (!(await replay.text()).includes("Only stewards")) throw new Error("no refusal message");
  // Control: the organiser replaying the same request does apply it, so the refusal is the authorisation check.
  await org.request.post(req.url(), { headers, data: body });
  const ctrl = (await db.query("select curator_note from themes where id=$1", [themeId])).rows[0].curator_note;
  if (ctrl !== "Captured organiser note") throw new Error("control replay by organiser did not apply");
});

await step("old URLs redirect", async () => {
  for (const [from, to] of [["/programme/speakers", "/experts"], ["/resources/venue", "/venue"], ["/resources/budget", "/funding/budget"], ["/programme/themes", "/themes"]]) {
    const r = await guest.goto(base + from);
    if (!r.url().endsWith(to)) throw new Error(`${from} → ${r.url()}`);
  }
});

for (const r of results) console.log(r.join(" · "));
if (errors.length) console.log("page errors:", [...new Set(errors)].join(" | "));
console.log(`${results.filter((r) => r[0] === "PASS").length}/${results.length} passed`);
await browser.close();
await db.end();
process.exit(results.some((r) => r[0] === "FAIL") || errors.length ? 1 : 0);
