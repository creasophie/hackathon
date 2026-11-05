import { getLedger } from "@/lib/ledger";
import { timeAgo } from "@/lib/utils";

/** Visual hash chain of the public activity log: the platform's "trust infrastructure" made visible. */
export async function LedgerChain() {
  const { head, length, blocks } = await getLedger(10);
  return (
    <section aria-labelledby="ledger-title" className="relative isolate overflow-hidden rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line sm:p-7">
      <div className="absolute inset-0 -z-10 hairline-grid opacity-40" aria-hidden />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Public ledger · SHA-256 hash chain</p>
          <h2 id="ledger-title" className="display text-[clamp(1.8rem,3.6vw,2.8rem)]">Every action, chained.</h2>
          <p className="mt-2 max-w-xl text-sm text-ivory-dim">
            Each block fingerprints one action together with the block before it. Rewrite any past entry and every hash after it
            changes, so the record of how this initiative was built stays verifiable.
          </p>
        </div>
        <div className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-ivory-mute">
          <p>{length} {length === 1 ? "block" : "blocks"}</p>
          <p className="mt-1 normal-case tracking-normal text-lime" title={head}>head {head.slice(0, 16)}…</p>
        </div>
      </div>
      {blocks.length === 0 ? (
        <p className="mt-6 font-mono text-xs text-ivory-mute">Genesis block pending: the first action on the platform starts the chain.</p>
      ) : (
        <ol className="ledger-track mt-7 flex gap-3 overflow-x-auto pb-3">
          {blocks.map((b, i) => (
            <li key={b.hash} className="ledger-block relative w-60 shrink-0 rounded-[var(--radius-sm)] bg-ink/80 p-4 ring-1 ring-inset ring-line" style={{ animationDelay: `${i * 0.35}s` }}>
              <p className="flex justify-between font-mono text-[0.62rem] uppercase tracking-[0.12em] text-ivory-mute">
                <span>#{b.n}</span>
                <span>{timeAgo(b.at)}</span>
              </p>
              <p className="mt-2 line-clamp-2 text-[0.82rem] leading-snug text-ivory">{b.summary}</p>
              <p className="mt-3 break-all font-mono text-[0.6rem] leading-relaxed text-signal">{b.hash.slice(0, 32)}</p>
              <p className="break-all font-mono text-[0.6rem] leading-relaxed text-ivory-mute">← {b.prev.slice(0, 24)}</p>
              {i < blocks.length - 1 ? <span aria-hidden className="absolute -right-3 top-1/2 h-px w-3 bg-line-strong" /> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
