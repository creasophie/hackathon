import Link from "next/link";
import { Avatar, Badge } from "@/components/ui";
import type { PublicPerson } from "@/lib/people";

export function PersonCard({ p }: { p: PublicPerson }) {
  return (
    <Link
      href={`/people/${p.handle}`}
      className="group grid gap-3 rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line transition hover:ring-line-strong"
    >
      <div className="flex items-center gap-3">
        <Avatar seed={p.avatarSeed} name={p.name} size={48} />
        <div className="min-w-0">
          <p className="truncate font-medium group-hover:text-signal">{p.name}</p>
          {p.headline ? <p className="line-clamp-2 text-sm text-ivory-dim">{p.headline}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {p.participationRoles.map((r) => (
          <Badge key={r} tone="signal">{r}</Badge>
        ))}
        {p.lookingForTeam ? <Badge tone="lime">looking for team</Badge> : null}
      </div>
      {p.skills.length ? <p className="text-xs text-ivory-mute">{p.skills.slice(0, 5).join(" · ")}</p> : null}
      {p.location || p.organisation ? (
        <p className="font-mono text-[0.7rem] uppercase tracking-wider text-ivory-mute">
          {[p.organisation, p.location].filter(Boolean).join(" — ")}
        </p>
      ) : null}
    </Link>
  );
}
