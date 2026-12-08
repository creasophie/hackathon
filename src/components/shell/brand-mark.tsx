/** Brand mark shared with the PEACE IPO concept site: a circle and a rising line, now in heart green. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M7 33 L18 25 L25 29 L41 13" fill="none" stroke="var(--signal)" strokeWidth="3" strokeLinecap="square" />
      <path d="M33 13 H41 V21" fill="none" stroke="var(--signal)" strokeWidth="3" strokeLinecap="square" />
    </svg>
  );
}
