import type { ReactNode } from "react";

/** Minimal, safe text renderer: "#" headings, "- " bullets, paragraphs. Works line by line, so headings need no blank line around them. */
export function DocBody({ body }: { body: string }) {
  const lines = body.replace(/\r/g, "").split("\n");
  if (!body.trim()) return <p className="text-ivory-mute">This doc is empty. Edit it to add content.</p>;
  const out: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) out.push(<p key={out.length} className="whitespace-pre-line">{para.join("\n")}</p>);
    if (list.length) {
      out.push(
        <ul key={out.length} className="ml-5 list-disc space-y-1">
          {list.map((l, j) => <li key={j}>{l}</li>)}
        </ul>,
      );
    }
    para = [];
    list = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const li = line.match(/^\s*[-*]\s+(.*)$/);
    if (!line.trim()) flush();
    else if (h) {
      flush();
      out.push(
        <h2 key={out.length} className={`${h[1].length === 1 ? "text-3xl" : "text-2xl"} display mt-4 text-ivory`}>
          {h[2]}
        </h2>,
      );
    } else if (li) {
      if (para.length) flush();
      list.push(li[1]);
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <div className="grid gap-4 leading-relaxed text-ivory-dim">{out}</div>;
}

/** Plain-text excerpt without markdown markers, for lists and cards. */
export function docExcerpt(body: string, n = 160) {
  return body
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
}
