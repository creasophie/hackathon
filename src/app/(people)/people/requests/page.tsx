import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { joinRequests } from "@/db/schema";
import { Badge, EmptyState, PageHeader, Section } from "@/components/ui";
import { RequestCard } from "@/components/people/request-card";
import { requireSteward } from "@/lib/session";
import { DISCIPLINE_COLOR, normalizeDisciplines } from "@/lib/taxonomy";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Requests to join" };
export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  await requireSteward("/people/requests");
  const rows = await db.select().from(joinRequests).orderBy(desc(joinRequests.createdAt)).limit(200);
  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");

  return (
    <>
      <PageHeader
        eyebrow="Stewards"
        title="Requests to join"
        lede="Read each request. Approving it creates an invitation for that email address and sends it. Declining closes it without a message."
      />
      <Section eyebrow={`${pending.length} waiting`} title="To read">
        {pending.length === 0 ? <EmptyState title="Nothing waiting" body="New requests appear here." /> : null}
        <div className="grid gap-4">
          {pending.map((r) => (
            <RequestCard
              key={r.id}
              r={{
                id: r.id,
                name: r.name,
                email: r.email,
                about: r.about,
                extra: r.extra,
                showName: r.showName,
                creditIdeas: r.creditIdeas,
                when: formatDate(r.createdAt),
                fields: normalizeDisciplines(r.disciplines).map((d) => ({ name: d, color: DISCIPLINE_COLOR[d].light })),
              }}
            />
          ))}
        </div>
      </Section>
      {done.length ? (
        <Section eyebrow="Handled" title="Earlier">
          <ul className="grid gap-2">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ivory py-3">
                <span>{r.name} <span className="text-ivory-mute">· {r.email}</span></span>
                <span className="flex items-center gap-3">
                  <span className="mono-label">{r.decidedAt ? formatDate(r.decidedAt) : ""}</span>
                  <Badge tone={r.status === "approved" ? "lime" : "muted"}>{r.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
