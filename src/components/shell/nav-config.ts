/**
 * Primary navigation, in the order people meet the initiative. Each feature module owns the routes under its href.
 * `members: true` items are only shown, and only open, once someone is signed in.
 */
export const NAV = [
  { href: "/vision", label: "Vision", members: false },
  { href: "/people", label: "People", members: false },
  { href: "/themes", label: "Proposals", members: false },
  { href: "/experts", label: "Experts", members: false },
  { href: "/programme", label: "Programme", members: false },
  { href: "/lab", label: "Lab", members: false },
  { href: "/venue", label: "Venue", members: true },
  { href: "/funding", label: "Funding", members: false },
  { href: "/results", label: "Results", members: false },
] as const;

/** Behind the scenes: the organising team's tools. Still open to everyone, just not in the main menu. */
export const BACKSTAGE = [
  { href: "/organise", label: "Organise" },
  { href: "/decide", label: "Decisions" },
  { href: "/groups", label: "Groups" },
  { href: "/docs", label: "Documentation" },
  { href: "/activity", label: "Live activity" },
  { href: "/art", label: "Art collection" },
] as const;
