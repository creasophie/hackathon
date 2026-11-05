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

export const artists: Artist[] = [
  {
    slug: "nicolas-bets",
    name: "Nicolas Bets",
    exhibition: "Exhibition #11",
    bio: "Lead artist of the World Peace Goes Public collection. The works shown here come from Exhibition #11, made for both posters and screens. They set the visual tone of the initiative: dense, luminous, and impossible to reduce to a slogan.",
  },
  {
    slug: "jvde",
    name: "JvdE",
    exhibition: "Exhibition #3",
    bio: "Works from Exhibition #3, made for print and for screens. They bring a second voice into the collection and sit alongside the organising work across the platform.",
  },
];

export const artworks: Artwork[] = [
  {
    "slug": "nicolas-bets-bigoudi-party",
    "title": "Bigoudi Party",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/bigoudi-party-1600.webp",
    "width": 1024,
    "height": 720,
    "palette": [
      "#cde9da",
      "#7a5342",
      "#b68666",
      "#cdbdab"
    ],
    "moods": [
      "future",
      "calm",
      "ai",
      "collective"
    ]
  },
  {
    "slug": "nicolas-bets-bigoudis-party-2-2",
    "title": "Bigoudis Party 2 #2",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/bigoudis-party-2-2-1600.webp",
    "width": 1600,
    "height": 2398,
    "palette": [
      "#e2cfc9",
      "#3b4b3c",
      "#c7706c",
      "#92aba8"
    ],
    "moods": [
      "energy",
      "calm",
      "collective",
      "human"
    ]
  },
  {
    "slug": "nicolas-bets-cloudy-bob-sinclar",
    "title": "Cloudy Bob Sinclar",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/cloudy-bob-sinclar-1600.webp",
    "width": 1028,
    "height": 720,
    "palette": [
      "#87735f",
      "#a39b91",
      "#ccdad3",
      "#524337"
    ],
    "moods": [
      "energy",
      "economy",
      "calm"
    ]
  },
  {
    "slug": "nicolas-bets-crazy-bathroom-02",
    "title": "Crazy Bathroom #02",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/crazy-bathroom-02-1600.webp",
    "width": 720,
    "height": 1079,
    "palette": [
      "#64685b",
      "#97826b",
      "#78a387",
      "#c6bca1"
    ],
    "moods": [
      "future",
      "economy"
    ]
  },
  {
    "slug": "nicolas-bets-curlers-and-spiders-in-la",
    "title": "Curlers And Spiders in LA",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/curlers-and-spiders-in-la-1600.webp",
    "width": 1600,
    "height": 2397,
    "palette": [
      "#bca9a0",
      "#504c1f",
      "#967c6b",
      "#e3dcdb"
    ],
    "moods": [
      "energy",
      "calm",
      "human",
      "network"
    ]
  },
  {
    "slug": "nicolas-bets-exhibition-11-poap",
    "title": "Exhibition 11 POAP",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/exhibition-11-poap-1600.webp",
    "width": 1600,
    "height": 2845,
    "palette": [
      "#060604",
      "#9d9791",
      "#3c5251",
      "#e5d8d3"
    ],
    "moods": [
      "ai",
      "network"
    ]
  },
  {
    "slug": "nicolas-bets-exhibition-11-key-visual",
    "title": "Exhibition 11 key visual",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/exhibition-11-key-visual-1600.webp",
    "width": 1600,
    "height": 1600,
    "palette": [
      "#050505",
      "#495554",
      "#e3e0dd",
      "#a59791"
    ],
    "moods": [
      "ai",
      "energy",
      "future"
    ]
  },
  {
    "slug": "nicolas-bets-exhibition-11-museum-screen",
    "title": "Exhibition 11 museum screen",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/exhibition-11-museum-screen-1600.webp",
    "width": 1600,
    "height": 2845,
    "palette": [
      "#040504",
      "#d5cac4",
      "#304c4a",
      "#86837d"
    ],
    "moods": [
      "ai",
      "calm",
      "energy"
    ]
  },
  {
    "slug": "nicolas-bets-hotel-amour-5",
    "title": "Hotel Amour #5",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/hotel-amour-5-1600.webp",
    "width": 1600,
    "height": 2400,
    "palette": [
      "#049795",
      "#03413d",
      "#9c435a",
      "#64bdc5"
    ],
    "moods": [
      "future",
      "ai",
      "collective"
    ]
  },
  {
    "slug": "nicolas-bets-party-in-curlers",
    "title": "Party in Curlers",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/party-in-curlers-1600.webp",
    "width": 1600,
    "height": 1028,
    "palette": [
      "#d8d2c3",
      "#a8aea6",
      "#6f8c8e",
      "#634f28"
    ],
    "moods": [
      "energy",
      "calm",
      "collective",
      "human"
    ]
  },
  {
    "slug": "nicolas-bets-sahara",
    "title": "Sahara",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/sahara-1600.webp",
    "width": 1600,
    "height": 1071,
    "palette": [
      "#936454",
      "#af7b63",
      "#c0c2af",
      "#7c9c9b"
    ],
    "moods": [
      "energy",
      "economy",
      "calm"
    ]
  },
  {
    "slug": "nicolas-bets-water-groove-1",
    "title": "Water Groove #1",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/water-groove-1-1600.webp",
    "width": 1600,
    "height": 2844,
    "palette": [
      "#e2cbb7",
      "#632919",
      "#c29277",
      "#a04f3b"
    ],
    "moods": [
      "energy",
      "calm",
      "future",
      "economy"
    ]
  },
  {
    "slug": "nicolas-bets-where-is-my-wife-by-cadolle-2",
    "title": "Where Is My Wife By Cadolle #2",
    "artist": "Nicolas Bets",
    "artistSlug": "nicolas-bets",
    "series": "Exhibition #11",
    "src": "/art/nicolas-bets/where-is-my-wife-by-cadolle-2-1600.webp",
    "width": 1600,
    "height": 1068,
    "palette": [
      "#4a494a",
      "#aeb1b3",
      "#dbdfe1",
      "#7a797a"
    ],
    "moods": [
      "human",
      "network"
    ]
  },
  {
    "slug": "jvde-exhibition-3-poap",
    "title": "Exhibition 3 POAP",
    "artist": "JvdE",
    "artistSlug": "jvde",
    "series": "Exhibition #3",
    "src": "/art/jvde/exhibition-3-poap-1600.webp",
    "width": 1600,
    "height": 2845,
    "palette": [
      "#0f0f0f",
      "#4c4b43",
      "#cdc3aa",
      "#8b836f"
    ],
    "moods": [
      "ai",
      "collective"
    ]
  },
  {
    "slug": "jvde-exhibition-3-key-visual",
    "title": "Exhibition 3 key visual",
    "artist": "JvdE",
    "artistSlug": "jvde",
    "series": "Exhibition #3",
    "src": "/art/jvde/exhibition-3-key-visual-1600.webp",
    "width": 1600,
    "height": 1600,
    "palette": [
      "#090909",
      "#5e5d54",
      "#bdb096",
      "#ededed"
    ],
    "moods": [
      "ai",
      "collective",
      "human"
    ]
  },
  {
    "slug": "jvde-exhibition-3-museum-screen",
    "title": "Exhibition 3 museum screen",
    "artist": "JvdE",
    "artistSlug": "jvde",
    "series": "Exhibition #3",
    "src": "/art/jvde/exhibition-3-museum-screen-1600.webp",
    "width": 1600,
    "height": 2845,
    "palette": [
      "#cac0a7",
      "#3f3f39",
      "#090a0a",
      "#817966"
    ],
    "moods": [
      "energy",
      "calm",
      "economy"
    ]
  }
];

export function getArtwork(slug: string | null | undefined): Artwork | undefined {
  return artworks.find((a) => a.slug === slug);
}

/** Deterministically pick an artwork for a context, preferring a mood. Never throws. */
export function pickArtwork(key: string, mood?: string): Artwork | undefined {
  // Exhibition promo visuals (posters, POAPs, museum screens) carry printed text: keep them for the gallery only.
  const usable = artworks.filter((a) => !/exhibition-\d+-(poap|museum-screen|key-visual)/.test(a.slug));
  const base = usable.length ? usable : artworks;
  const pool = (mood ? base.filter((a) => a.moods.includes(mood)) : []).concat(base);
  if (pool.length === 0) return undefined;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

export function artworksByArtist(artistSlug: string) {
  return artworks.filter((a) => a.artistSlug === artistSlug);
}
