import Image from "next/image";
import Link from "next/link";
import { getArtwork } from "@/content/artworks";
import { Badge, StatusBadge } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import type { Theme } from "@/lib/programme";

export function ThemeCard({ theme, count, upvoted, signedIn, challengeCount }: { theme: Theme; count: number; upvoted: boolean; signedIn: boolean; challengeCount: number }) {
  const art = getArtwork(theme.artwork);
  const href = `/programme/themes/${theme.slug}`;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] bg-ink-1 ring-1 ring-inset ring-line transition hover:ring-line-strong">
      {art ? (
        <div className="relative aspect-[16/9] overflow-hidden">
          <Image src={art.src} alt={`${art.title} by ${art.artist}`} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
        </div>
      ) : (
        <div className="aspect-[16/9] bg-[radial-gradient(circle_at_30%_30%,rgba(255,91,31,0.25),transparent_60%),radial-gradient(circle_at_80%_70%,rgba(157,140,255,0.2),transparent_55%)]" aria-hidden />
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-2">
          <StatusBadge status={theme.status} />
          <Badge tone="muted">{challengeCount} challenge{challengeCount === 1 ? "" : "s"}</Badge>
        </div>
        <h3 className="display text-2xl">
          <Link href={href} className="after:absolute after:inset-0 hover:text-signal">
            {theme.title}
          </Link>
        </h3>
        <p className="text-sm text-ivory-dim">{theme.tagline}</p>
        <div className="relative z-10 mt-auto">
          <UpvoteButton targetType="theme" targetId={theme.id} count={count} upvoted={upvoted} signedIn={signedIn} path="/programme" />
        </div>
      </div>
    </article>
  );
}
