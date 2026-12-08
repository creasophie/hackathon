/** Primary navigation, in the order people meet the initiative. Each feature module owns the routes under its href. */
export const NAV = [
  { href: "/vision", label: "Vision" },
  { href: "/people", label: "People" },
  { href: "/themes", label: "Themes" },
  { href: "/experts", label: "Experts" },
  { href: "/programme", label: "Programme" },
  { href: "/lab", label: "Lab" },
  { href: "/venue", label: "Venue" },
  { href: "/funding", label: "Funding" },
  { href: "/results", label: "Results" },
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
