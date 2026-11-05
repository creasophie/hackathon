/**
 * Curated artworks from the World Peace Goes Public art collection.
 * Images live in /public/art/<artist-slug>/<file>. OWNED BY THE ART AGENT.
 *
 * Contract used across the site (do not change field names):
 */
export type Artwork = {
  slug: string;
  title: string;
  artist: string;
  artistSlug: string;
  year?: string;
  series?: string;
  /** Public path to an optimised still, e.g. "/art/nicolas-bets/xyz-1600.webp" */
  src: string;
  width: number;
  height: number;
  /** Optional short looping video (public path, mp4). `src` acts as the poster. */
  video?: string;
  /** 2–4 dominant hex colours, used for accents and gradients near the work. */
  palette: string[];
  description?: string;
  /** Themes/moods this work suits: "ai", "collective", "economy", "future", "human", "network", "energy", "calm" … */
  moods: string[];
};

export type Artist = {
  slug: string;
  name: string;
  bio: string;
  exhibition?: string;
  link?: string;
};

export const artists: Artist[] = [];

export const artworks: Artwork[] = [];

export function getArtwork(slug: string | null | undefined): Artwork | undefined {
  return artworks.find((a) => a.slug === slug);
}

/** Deterministically pick an artwork for a context, preferring a mood. Never throws. */
export function pickArtwork(key: string, mood?: string): Artwork | undefined {
  const pool = (mood ? artworks.filter((a) => a.moods.includes(mood)) : []).concat(artworks);
  if (pool.length === 0) return undefined;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

export function artworksByArtist(artistSlug: string) {
  return artworks.filter((a) => a.artistSlug === artistSlug);
}
