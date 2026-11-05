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
      "#cdeadb",
      "#7b5442",
      "#b68667",
      "#cdbeac"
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
      "#e3cfc9",
      "#3c4b3c",
      "#92aba8",
      "#c8706c"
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
      "#887460",
      "#a39c93",
      "#ccdad3",
      "#534338"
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
    "height": 1080,
    "palette": [
      "#62685c",
      "#95806a",
      "#78a486",
      "#c5bba0"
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
      "#bba99f",
      "#4f4c1d",
      "#947a6a",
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
      "#070705",
      "#9f9892",
      "#3e5655",
      "#e5dad4"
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
      "#485453",
      "#e2dfdc",
      "#a1938d"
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
      "#d4c8c2",
      "#040404",
      "#7b7e78",
      "#2d4948"
    ],
    "moods": [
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
      "#049896",
      "#04423e",
      "#9e455c",
      "#64bec6"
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
      "#d8d3c3",
      "#a8aea7",
      "#6f8b8e",
      "#634e26"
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
      "#926454",
      "#af7b63",
      "#bfc2af",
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
      "#c19277",
      "#a04e3a"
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
      "#4b4b42",
      "#0e0e0e",
      "#cec3aa",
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
      "#090a09",
      "#5d5c54",
      "#bdb094",
      "#ebebeb"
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
      "#40413a",
      "#0a0a0a",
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
