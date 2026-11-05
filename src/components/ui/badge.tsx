import type { ReactNode } from "react";
import { cn, humanize } from "@/lib/utils";

export type Tone = "neutral" | "signal" | "lime" | "violet" | "cyan" | "danger" | "muted";

const toneClass: Record<Tone, string> = {
  neutral: "bg-ivory/8 text-ivory ring-line-strong",
  signal: "bg-signal/14 text-signal ring-signal/35",
  lime: "bg-lime/12 text-lime ring-lime/35",
  violet: "bg-violet/14 text-violet ring-violet/35",
  cyan: "bg-cyan/12 text-cyan ring-cyan/35",
  danger: "bg-danger/12 text-danger ring-danger/40",
  muted: "bg-transparent text-ivory-mute ring-line",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[0.68rem] uppercase tracking-[0.08em] ring-1 ring-inset whitespace-nowrap",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Consistent colours for every status value used in the schema.
 * Unknown statuses fall back to neutral.
 */
const statusTone: Record<string, Tone> = {
  // generic progress
  open: "signal",
  proposed: "violet",
  decided: "lime",
  draft: "muted",
  discussion: "cyan",
  voting: "signal",
  accepted: "lime",
  rejected: "danger",
  withdrawn: "muted",
  // tasks
  todo: "muted",
  doing: "signal",
  review: "violet",
  done: "lime",
  // milestones
  upcoming: "cyan",
  at_risk: "danger",
  missed: "danger",
  // groups
  forming: "violet",
  active: "lime",
  closed: "muted",
  // ideas
  new: "cyan",
  shortlisted: "signal",
  adopted: "lime",
  parked: "muted",
  // programme
  adopted_theme: "lime",
  archived: "muted",
  in_progress: "signal",
  suggested: "violet",
  contacted: "cyan",
  confirmed: "lime",
  declined: "muted",
  scheduled: "lime",
  // resources
  candidate: "violet",
  visiting: "cyan",
  negotiating: "signal",
  arranged: "lime",
  not_needed: "muted",
  prospect: "muted",
  in_talks: "signal",
  committed: "lime",
  estimate: "violet",
  paid: "lime",
  received: "lime",
  offered: "cyan",
  delivered: "lime",
  funded: "lime",
  awarded: "lime",
  // projects
  idea: "violet",
  prototype: "cyan",
  pilot: "signal",
  continuing: "lime",
};

export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  return (
    <Badge tone={statusTone[status] ?? "neutral"} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label ?? humanize(status)}
    </Badge>
  );
}
