import type { ReactNode } from "react";
import { PageHeader, Tabs } from "@/components/ui";
import { pickArtwork } from "@/content/artworks";
import { resourceTabs } from "@/lib/resources";

export function ResourcesHeader({ active, title, lede, actions }: { active: string; title: ReactNode; lede?: ReactNode; actions?: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Venue, partners & funding" title={title} lede={lede} actions={actions} art={pickArtwork("resources", "economy")?.src} />
      <div className="wrap pt-6">
        <Tabs items={resourceTabs} active={active} />
      </div>
    </>
  );
}

export function SignInHint({ next, what }: { next: string; what: string }) {
  return (
    <p className="text-sm text-ivory-dim">
      <a href={`/login?next=${encodeURIComponent(next)}`} className="text-signal hover:underline">
        Sign in
      </a>{" "}
      to {what}.
    </p>
  );
}
