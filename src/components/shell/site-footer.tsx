import Link from "next/link";
import { NAV } from "./nav-config";
import { BrandMark } from "./brand-mark";

export function SiteFooter() {
  return (
    <footer className="relative isolate mt-24 overflow-hidden border-t border-line">
      <div aria-hidden className="absolute inset-0 -z-10 aurora opacity-60" />
      <p aria-hidden className="display outline-text pointer-events-none absolute -bottom-[0.18em] left-1/2 -z-10 -translate-x-1/2 whitespace-nowrap text-[18vw] leading-none opacity-[0.08]">Goes Public</p>
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="grid gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="size-9" />
            <p className="display text-3xl">World Peace Goes Public</p>
          </div>
          <p className="max-w-md text-sm text-ivory-dim">
            An open, community-organised hackathon, planned for mid-January 2027 in Amsterdam. Everything is built in the open:
            date, venue, programme, partners and funding are decided together, on this platform.
          </p>
        </div>
        <nav aria-label="Footer" className="grid content-start gap-2 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-ivory-dim hover:text-ivory">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="grid content-start gap-2 text-sm">
          <Link href="/art" className="text-ivory-dim hover:text-ivory">The art collection</Link>
          <Link href="/docs" className="text-ivory-dim hover:text-ivory">Shared documentation</Link>
          <Link href="/activity" className="text-ivory-dim hover:text-ivory">Live activity</Link>
          <a href="https://world-peace-goes-public.vercel.app/" className="text-ivory-dim hover:text-ivory" target="_blank" rel="noreferrer">
            The PEACE IPO concept ↗
          </a>
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-2 border-t border-line py-5 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ivory-mute">
        <span>A proposal in development · nothing here is an offer or a request for money</span>
        <span>Based on an original idea by Elena Simons (2008)</span>
      </div>
    </footer>
  );
}
