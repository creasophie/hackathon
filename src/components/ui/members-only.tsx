import { LinkButton } from "./button";
import { PageHeader } from "./layout-bits";

/** Shown instead of a members-only page. `next` brings people back to the page after they log in. */
export function MembersOnly({ eyebrow, title, next }: { eyebrow: string; title: string; next: string }) {
  return (
    <>
      <PageHeader
        eyebrow={`${eyebrow} · members only`}
        title={title}
        lede="This part is for members of the platform. Members are invited, or can ask to join."
        actions={
          <>
            <LinkButton href={`/login?next=${encodeURIComponent(next)}`}>Log in</LinkButton>
            <LinkButton href="/join" variant="secondary">Join</LinkButton>
          </>
        }
      />
    </>
  );
}

/** A small inline notice where part of a public page is for members. */
export function MembersNote({ children, next }: { children: React.ReactNode; next: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-dashed border-ivory p-5">
      <p className="max-w-[40em]">{children}</p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href={`/login?next=${encodeURIComponent(next)}`} size="sm">Log in</LinkButton>
        <LinkButton href="/join" size="sm" variant="secondary">Join</LinkButton>
      </div>
    </div>
  );
}
