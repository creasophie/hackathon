export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Append a short random suffix to make slugs unique without a lookup. */
export function uniqueSlug(input: string) {
  return `${slugify(input) || "item"}-${Math.random().toString(36).slice(2, 7)}`;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Amsterdam",
});

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return dateFmt.format(typeof d === "string" ? new Date(d) : d);
}

export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return dateTimeFmt.format(typeof d === "string" ? new Date(d) : d);
}

export function timeAgo(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const s = Math.round((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

const euroFmt = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export function euro(n: number | null | undefined) {
  return n == null ? "—" : euroFmt.format(n);
}

/** Parse a comma/newline separated list from a form field into trimmed unique strings. */
export function parseList(value: FormDataEntryValue | null | undefined): string[] {
  if (typeof value !== "string") return [];
  return [...new Set(value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 40);
}

export function str(value: FormDataEntryValue | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export function optStr(value: FormDataEntryValue | null | undefined): string | null {
  const s = str(value);
  return s ? s : null;
}

export function optInt(value: FormDataEntryValue | null | undefined): number | null {
  const s = str(value);
  if (!s) return null;
  const n = Number.parseInt(s.replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

export function humanize(s: string) {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An optional uuid from a form field; anything that isn't a uuid becomes null instead of a database error. */
export function optUuid(value: FormDataEntryValue | null | undefined): string | null {
  const s = str(value);
  return UUID_RE.test(s) ? s : null;
}
