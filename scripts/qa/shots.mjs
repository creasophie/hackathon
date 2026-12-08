import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const out = process.argv[2];
const pages = process.argv.slice(3);
const b = await chromium.launch();
for (const [w, h, tag] of [[1440, 900, "d"], [390, 844, "m"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  for (const path of pages) {
    const r = await p.goto(base + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(600);
    const name = `${out}/${tag}${path.replace(/\//g, "_") || "_home"}.png`;
    await p.screenshot({ path: name, fullPage: process.env.FULL === "1" });
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(tag, path, r.status(), overflow ? "H-OVERFLOW" : "", errs.splice(0).join(" | "));
  }
}
await b.close();
