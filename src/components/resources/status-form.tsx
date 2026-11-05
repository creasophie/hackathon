import { humanize } from "@/lib/utils";

/** Small inline form to move an item to another status (server action returning void). */
export function StatusForm({
  action,
  id,
  current,
  options,
  label = "Status",
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  current: string;
  options: readonly string[];
  label?: string;
}) {
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`st-${id}`}>
        {label}
      </label>
      <select
        id={`st-${id}`}
        name="status"
        defaultValue={current}
        className="h-8 rounded-full bg-ink-2 px-3 text-xs text-ivory ring-1 ring-inset ring-line outline-none focus:ring-signal/70"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {humanize(o)}
          </option>
        ))}
      </select>
      <button type="submit" className="h-8 rounded-full px-3 text-xs text-ivory-dim ring-1 ring-inset ring-line-strong hover:text-ivory hover:ring-signal">
        Set
      </button>
    </form>
  );
}
