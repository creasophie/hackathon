/**
 * Shared vocabulary for people, themes and the community visualisation.
 * Client-safe (no server imports): used by forms, the constellation and filters.
 *
 * Colour system: each discipline owns one categorical slot, in a fixed order that
 * was validated for colour-vision deficiency (adjacent ΔE ≥ 8.4) on both the light
 * page surface and the dark "sky" of the constellation. Colour always travels with
 * a second cue (cluster position + label, or a text label), never alone.
 */

export const PARTICIPATION_ROLES = [
  "participant",
  "expert",
  "speaker",
  "organiser",
  "partner",
  "supporter",
  "volunteer",
  "artist",
] as const;
export type ParticipationRole = (typeof PARTICIPATION_ROLES)[number];

/** One line per role, so people can see what each choice means. "Participant" is the hacker on the day. */
export const ROLE_INFO: Record<ParticipationRole, { label: string; hint: string }> = {
  participant: { label: "Participant", hint: "I want to hack along on the day" },
  expert: { label: "Expert", hint: "I bring knowledge on a theme" },
  speaker: { label: "Speaker", hint: "I could give a short talk" },
  organiser: { label: "Organiser", hint: "I help make it happen" },
  partner: { label: "Partner", hint: "My organisation wants to be involved" },
  supporter: { label: "Supporter", hint: "I support from a distance" },
  volunteer: { label: "Volunteer", hint: "I can lend a hand" },
  artist: { label: "Artist", hint: "I bring art and imagination" },
};

/** Roles that mean "contributes knowledge or ideas" rather than hacking on the day. */
export const CONTRIBUTOR_ROLES: ParticipationRole[] = ["expert", "speaker", "partner", "supporter", "artist"];

export const DISCIPLINES = [
  "Technology & AI",
  "Finance & economics",
  "Peacebuilding & mediation",
  "Research & education",
  "Art & design",
  "Policy & law",
  "Community & facilitation",
  "Media & storytelling",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

/** Validated categorical slots: light page surface / dark constellation sky. Same order as DISCIPLINES. */
const SLOTS = [
  { light: "#2563eb", dark: "#5b8dff" }, // Technology & AI: blue
  { light: "#f07d1a", dark: "#f59a4a" }, // Finance & economics: orange
  { light: "#10a8a0", dark: "#2cc9c0" }, // Peacebuilding & mediation: turquoise
  { light: "#8a5a2e", dark: "#c08a58" }, // Research & education: brown
  { light: "#e0449e", dark: "#f06cb8" }, // Art & design: pink
  { light: "#5ea526", dark: "#86cf4a" }, // Policy & law: green
  { light: "#a23fe0", dark: "#c27af0" }, // Community & facilitation: purple
  { light: "#e0483f", dark: "#f27068" }, // Media & storytelling: red
] as const;

export const DISCIPLINE_COLOR: Record<Discipline, { light: string; dark: string }> = Object.fromEntries(
  DISCIPLINES.map((d, i) => [d, SLOTS[i]]),
) as Record<Discipline, { light: string; dark: string }>;

/** Neutral for people who did not pick a discipline yet. */
export const UNSPECIFIED = { light: "#8a8f8c", dark: "#a7b0ac" };

/**
 * The first registration form had 16 fine-grained disciplines. They are kept in the
 * database untouched and folded into the current 8 when read.
 */
const LEGACY: Record<string, Discipline> = {
  "AI & machine learning": "Technology & AI",
  "Software engineering": "Technology & AI",
  "Robotics & hardware": "Technology & AI",
  "Blockchain & web3": "Finance & economics",
  "Economics & finance": "Finance & economics",
  "Fundraising & partnerships": "Finance & economics",
  "Peacebuilding & mediation": "Peacebuilding & mediation",
  "Data & research": "Research & education",
  "Biotech & health": "Research & education",
  Education: "Research & education",
  "Design & UX": "Art & design",
  "Art & culture": "Art & design",
  "Policy & law": "Policy & law",
  "Community & facilitation": "Community & facilitation",
  "Event production": "Community & facilitation",
  "Media & storytelling": "Media & storytelling",
};

export function normalizeDiscipline(value: string): Discipline | null {
  if ((DISCIPLINES as readonly string[]).includes(value)) return value as Discipline;
  return LEGACY[value] ?? null;
}

/** Map stored values (current or legacy) to current disciplines, de-duplicated, in canonical order. */
export function normalizeDisciplines(values: readonly string[] | null | undefined): Discipline[] {
  const set = new Set<Discipline>();
  for (const v of values ?? []) {
    const d = normalizeDiscipline(v);
    if (d) set.add(d);
  }
  return DISCIPLINES.filter((d) => set.has(d));
}

/** The creative method the whole platform is organised around. */
export const METHOD_STAGES = ["collect", "experiment", "realize"] as const;
export type MethodStage = (typeof METHOD_STAGES)[number];

export const STAGE_INFO: Record<MethodStage, { n: string; label: string; verb: string; shape: string; body: string }> = {
  collect: {
    n: "01",
    label: "Collect",
    verb: "Go broad",
    shape: "Gather knowledge and perspectives",
    body: "Experts open with three-minute introductions and real problems. The group makes visible who is in the room, what they know and where they want to contribute.",
  },
  experiment: {
    n: "02",
    label: "Experiment",
    verb: "Go broad and deep",
    shape: "Explore possibilities",
    body: "Multidisciplinary groups talk, record the conversation and let AI surface insights and several possible directions. The group chooses what to explore further.",
  },
  realize: {
    n: "03",
    label: "Realize",
    verb: "Go narrow",
    shape: "Make something tangible",
    body: "Each group picks a direction and works towards a concrete result: a prototype, an instrument, an initiative, a proposal or a new way of organising.",
  },
};
