import Link from "next/link";
import { LiveRefresh } from "@/components/engagement/live-refresh";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Avatar, Card, PageHeader, Progress, Section, StatusBadge } from "@/components/ui";
import { MoveProposalForm, PositionForm, WithdrawForm } from "@/components/decide/forms";
import { PollCard } from "@/components/decide/bits";
import { Discussion } from "@/components/engagement/discussion";
import { evaluate, getPolls, getPositions, getProposalByNumber, tally } from "@/lib/decide";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getCurrentUser, isSteward } from "@/lib/session";
import { formatDate, timeAgo } from "@/lib/utils";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).number);
  const row = Number.isInteger(n) ? await getProposalByNumber(n) : null;
  return { title: row ? `#${n} ${row.p.title}` : "Proposal" };
}

const FLOW = ["discussion", "voting", "accepted"] as const;
const STANCE_COLOR: Record<string, string> = { support: "var(--lime)", neutral: "var(--ivory-mute, #888)", concern: "var(--signal)", object: "var(--danger, #ff4d4d)" };

export default async function ProposalPage({ params }: Props) {
  const n = Number((await params).number);
  if (!Number.isInteger(n) || n < 1) notFound();
  const row = await getProposalByNumber(n);
  if (!row) notFound();
  const { p } = row;
  const user = await getCurrentUser();
  const steward = isSteward(user);
  const [positions, pollsRes, kdMap] = await Promise.all([getPositions(p.id), getPolls({ proposalId: p.id, viewerId: user?.id }), getKeyDecisionMap()]);
  const t = tally(positions);
  const total = positions.length;
  const result = evaluate(p.decisionMethod, t);
  const mine = user ? positions.find((x) => x.userId === user.id) : undefined;
  const open = p.status === "discussion" || p.status === "voting";
  const path = `/decide/proposals/${p.number}`;
  const kd = p.resolvesKey ? kdMap[p.resolvesKey] : undefined;
  const stewardOptions = ["discussion", "voting", "accepted", "rejected"].filter((s) => s !== p.status);
  const flow: string[] = p.status === "rejected" || p.status === "withdrawn" ? ["discussion", p.status] : [...FLOW];
  const currentIdx = flow.indexOf(p.status);

  return (
    <>
      <LiveRefresh />
      <PageHeader
        eyebrow={`Proposal #${p.number} · ${p.category} · ${p.decisionMethod}`}
        title={p.title}
        lede={p.summary}
      >
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ivory-dim">
          <StatusBadge status={p.status} />
          <span>by {row.authorName ?? "the starting set (open for change)"}</span>
          <span className="font-mono text-xs">{timeAgo(p.createdAt)}</span>
          <Link href="/decide/proposals" className="text-signal hover:underline">← All proposals</Link>
        </div>
      </PageHeader>

      <Section className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="grid content-start gap-8">
          <ol className="flex flex-wrap items-center gap-2" aria-label="Status timeline">
            {flow.map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span className={i <= currentIdx ? "" : "opacity-40"}>
                  <StatusBadge status={s} />
                </span>
                {i < flow.length - 1 ? <span className="text-ivory-mute">→</span> : null}
              </li>
            ))}
            {p.decidedAt ? <li className="font-mono text-xs text-ivory-mute">decided {formatDate(p.decidedAt)}</li> : null}
          </ol>

          {p.outcome ? (
            <Card className="ring-lime/40">
              <p className="eyebrow mb-2">Outcome</p>
              <p className="whitespace-pre-wrap">{p.outcome}</p>
            </Card>
          ) : null}

          <article className="whitespace-pre-wrap text-[1.02rem] leading-relaxed text-ivory-dim">{p.body}</article>

          {kd ? (
            <Card>
              <p className="eyebrow mb-2">Resolves an open question · {kd.label}</p>
              <p className="text-sm text-ivory-dim">{kd.question}</p>
              <p className="mt-2 text-sm">
                Now: <span className="text-ivory">{kd.value}</span> <StatusBadge status={kd.status} className="ml-1" />
              </p>
              {p.resolvesValue ? <p className="mt-1 text-sm">If accepted: <span className="text-lime">{p.resolvesValue}</span></p> : null}
            </Card>
          ) : null}

          {pollsRes.map((r) => (
            <PollCard key={r.poll.id} r={r} signedIn={!!user} canManage={steward} />
          ))}

          <div>
            <h2 className="display mb-4 text-3xl">Positions</h2>
            {positions.length === 0 ? (
              <p className="text-sm text-ivory-mute">No positions yet.</p>
            ) : (
              <ul className="grid gap-3">
                {positions.map((x) => (
                  <li key={x.userId} className="flex gap-3 rounded-[var(--radius-sm)] bg-ink-1 p-3 ring-1 ring-inset ring-line">
                    <Avatar seed={x.avatarSeed} name={x.name} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium">{x.name}</span>
                        <span className="font-mono text-xs uppercase" style={{ color: STANCE_COLOR[x.stance] }}>{x.stance}</span>
                        <span className="font-mono text-xs text-ivory-mute">{timeAgo(x.updatedAt)}</span>
                      </div>
                      {x.reason ? <p className="mt-1 text-sm text-ivory-dim">{x.reason}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Discussion targetType="proposal" targetId={p.id} path={path} />
        </div>

        <aside className="grid content-start gap-5">
          <Card className="grid gap-4">
            <p className="eyebrow">Tally · {total} position{total === 1 ? "" : "s"}</p>
            {(["support", "neutral", "concern", "object"] as const).map((s) => (
              <div key={s} className="grid gap-1">
                <div className="flex justify-between text-sm">
                  <span className="capitalize">{s}</span>
                  <span className="font-mono tabular-nums">{t[s]}</span>
                </div>
                <Progress value={total ? t[s] / total : 0} color={STANCE_COLOR[s]} />
              </div>
            ))}
            <div className={`rounded-[var(--radius-sm)] p-3 ring-1 ring-inset ${result.passes ? "bg-lime/10 text-lime ring-lime/30" : "bg-signal/10 text-signal ring-signal/30"}`}>
              <p className="font-medium">{result.label}</p>
              <p className="text-xs opacity-80">{result.detail}</p>
            </div>
          </Card>

          {open ? (
            <Card>
              <p className="eyebrow mb-3">Your position</p>
              {user ? (
                <PositionForm proposalId={p.id} current={mine ? { stance: mine.stance, reason: mine.reason } : undefined} />
              ) : (
                <p className="text-sm text-ivory-dim">
                  <Link href={`/login?next=${path}`} className="text-signal underline">Sign in</Link> to take a position.
                </p>
              )}
            </Card>
          ) : null}

          {steward && p.status !== "withdrawn" ? (
            <Card>
              <p className="eyebrow mb-3">Organisers · move status</p>
              <MoveProposalForm proposalId={p.id} options={stewardOptions} />
            </Card>
          ) : null}
          {user && user.id === p.authorId && open ? <WithdrawForm proposalId={p.id} /> : null}
        </aside>
      </Section>
    </>
  );
}
