import { desc } from "drizzle-orm";
import { db } from "@/db";
import { joinRequests, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Admin-only CSV of email addresses. ?type=requests | members | all (default all). */
const cell = (v: string | null | undefined) => {
  let s = v ?? "";
  // Spreadsheet formula injection: a leading = + - @ would be run by Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.platformRole !== "admin") return new Response("Only admins can export email addresses.", { status: 403 });

  const type = new URL(req.url).searchParams.get("type");
  const want = type === "requests" || type === "members" ? type : "all";
  const rows: { source: string; name: string; email: string; status: string; hackathon: string; date: string }[] = [];

  if (want !== "members") {
    const reqs = await db.select().from(joinRequests).orderBy(desc(joinRequests.createdAt));
    for (const r of reqs) rows.push({ source: "request", name: r.name, email: r.email, status: r.status, hackathon: "", date: r.createdAt.toISOString().slice(0, 10) });
  }
  if (want !== "requests") {
    const members = await db.select().from(users).orderBy(desc(users.createdAt));
    for (const u of members) rows.push({ source: "member", name: u.name, email: u.email, status: u.platformRole, hackathon: u.attendingHackathon ?? "", date: u.createdAt.toISOString().slice(0, 10) });
  }

  const seen = new Set<string>();
  const unique = rows.filter((r) => {
    const k = r.email.trim().toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const csv = ["source,name,email,status,hackathon,date", ...unique.map((r) => [r.source, r.name, r.email, r.status, r.hackathon, r.date].map(cell).join(","))].join("\r\n");
  return new Response("\uFEFF" + csv + "\r\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="wpgp-emails-${want}.csv"`,
      "cache-control": "no-store",
    },
  });
}
