import Link from "next/link";
import { Avatar } from "@/components/ui";
import type { PublicPerson } from "@/lib/people";
import { DISCIPLINE_COLOR, ROLE_INFO } from "@/lib/taxonomy";

export function PersonCard({ p }: { p: PublicPerson }) {
  return (
    <Link
      href={`/people/${p.handle}`}
      className="group grid content-start gap-3 rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line transition hover:ring-line-strong"
    >
      <div className="flex items-center gap-3">
        <Avatar seed={p.avatarSeed} name={p.name} size={44} />
        <div className="min-w-0">
          <p className="truncate font-medium group-hover:text-signal">{p.name}</p>
          {p.organisation ? <p className="truncate text-sm text-ivory-dim">{p.organisation}</p> : null}
        </div>
      </div>
      <p className="text-xs text-ivory-mute">{p.participationRoles.map((r) => ROLE_INFO[r]?.label ?? r).join(" · ")}</p>
      {p.disciplines.length ? (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ivory-dim">
          {p.disciplines.map((d) => (
            <li key={d} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full" style={{ background: DISCIPLINE_COLOR[d].light }} />
              {d}
            </li>
          ))}
        </ul>
      ) : null}
      {p.offer ? <p className="line-clamp-2 text-sm text-ivory-dim">{p.offer}</p> : null}
    </Link>
  );
}
