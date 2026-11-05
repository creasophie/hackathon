/** Minimal, safe text renderer: "# " headings, "- " bullets, blank-line paragraphs. */
export function DocBody({ body }: { body: string }) {
  const blocks = body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return <p className="text-ivory-mute">This doc is empty. Edit it to add content.</p>;
  return (
    <div className="grid gap-4 leading-relaxed text-ivory-dim">
      {blocks.map((b, i) => {
        const h = b.match(/^(#{1,3})\s+(.*)$/);
        if (h && !b.includes("\n")) {
          const cls = h[1].length === 1 ? "display text-3xl text-ivory" : "display text-2xl text-ivory";
          return <h2 key={i} className={`${cls} mt-4`}>{h[2]}</h2>;
        }
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*]\s+/.test(l))) {
          return (
            <ul key={i} className="ml-5 list-disc space-y-1">
              {lines.map((l, j) => <li key={j}>{l.replace(/^[-*]\s+/, "")}</li>)}
            </ul>
          );
        }
        return <p key={i} className="whitespace-pre-line">{b}</p>;
      })}
    </div>
  );
}
