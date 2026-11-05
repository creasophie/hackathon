// Usage: node scripts/process-art.mjs <betsDir> <jvdeDir>
// Converts source images into optimised webp (1600 + 800) and rewrites the
// artworks array in src/content/artworks.ts between the GENERATED markers.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(new URL("..", import.meta.url).pathname);
const [betsDir, jvdeDir] = process.argv.slice(2);
const SOURCES = [
  { dir: betsDir, artistSlug: "nicolas-bets", artist: "Nicolas Bets", series: "Exhibition #11" },
  { dir: jvdeDir, artistSlug: "jvde", artist: "JvdE", series: "Exhibition #3" },
];
const IMG = /\.(png|jpe?g|webp|gif|tiff?)$/i;
const MOODS = ["ai", "collective", "economy", "future", "human", "network", "energy", "calm"];

function walk(d) {
  if (!d || !fs.existsSync(d)) return [];
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.isSymbolicLink()) return [];
    return e.isDirectory() ? walk(p) : IMG.test(e.name) ? [p] : [];
  });
}
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const cleanTitle = (f) => {
  let t = path.basename(f).replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s*-\s*kopie.*$/i, "").replace(/\s+/g, " ").trim();
  t = t.replace(/\b(\d{3,5}\s*[x×]\s*\d{3,5})\b/gi, "").replace(/\s+/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "Untitled";
};
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

async function palette(file) {
  const { data, info } = await sharp(file, { pages: 1 }).resize(24, 24, { fit: "cover" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = [];
  for (let i = 0; i < data.length; i += info.channels) px.push([data[i], data[i + 1], data[i + 2]]);
  // crude k-means k=4
  let c = [0, 0.33, 0.66, 0.99].map((f) => px[Math.floor(f * (px.length - 1))]);
  for (let it = 0; it < 8; it++) {
    const acc = c.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let bi = 0, bd = Infinity;
      c.forEach((q, i) => { const d = (p[0]-q[0])**2 + (p[1]-q[1])**2 + (p[2]-q[2])**2; if (d < bd) { bd = d; bi = i; } });
      acc[bi][0] += p[0]; acc[bi][1] += p[1]; acc[bi][2] += p[2]; acc[bi][3]++;
    }
    c = acc.map((a, i) => (a[3] ? [a[0]/a[3], a[1]/a[3], a[2]/a[3], a[3]] : [...c[i].slice(0,3), 0]));
  }
  c.sort((a, b) => (b[3] ?? 0) - (a[3] ?? 0));
  return c.map((q) => hex(q[0], q[1], q[2]));
}
function moodsFor(pal, i) {
  const [r, g, b] = [1, 3, 5].map((o) => parseInt(pal[0].slice(o, o + 2), 16));
  const m = new Set();
  const lum = (r + g + b) / 3;
  if (r > b + 20) m.add("energy"); else if (b > r + 10) m.add("future");
  if (lum < 70) m.add("ai"); else if (lum > 170) m.add("calm");
  m.add(MOODS[i % MOODS.length]);
  m.add(MOODS[(i * 3 + 1) % MOODS.length]);
  return [...m];
}

const out = [];
for (const s of SOURCES) {
  const files = walk(s.dir).sort();
  const destDir = path.join(root, "public/art", s.artistSlug);
  fs.mkdirSync(destDir, { recursive: true });
  const seen = new Set();
  for (const [i, f] of files.entries()) {
    try {
      const title = cleanTitle(f);
      const orient = /portrait/i.test(f) ? "portrait" : /landscape/i.test(f) ? "landscape" : "";
      let slug = slugify(`${s.artistSlug}-${title}${orient ? "-" + orient : ""}`);
      let n = 2; while (seen.has(slug)) slug = slugify(`${s.artistSlug}-${title}-${orient}`) + "-" + n++;
      seen.add(slug);
      const base = slug.replace(new RegExp("^" + s.artistSlug + "-"), "");
      const img = sharp(f, { pages: 1, limitInputPixels: 4e8 }).rotate();
      const meta = await img.metadata();
      const big = await sharp(f, { pages: 1, limitInputPixels: 4e8 }).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(destDir, `${base}-1600.webp`));
      await sharp(f, { pages: 1, limitInputPixels: 4e8 }).rotate().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(destDir, `${base}-800.webp`));
      const pal = await palette(f);
      out.push({ slug, title, artist: s.artist, artistSlug: s.artistSlug, series: s.series, src: `/art/${s.artistSlug}/${base}-1600.webp`, width: big.width, height: big.height, palette: pal, moods: moodsFor(pal, i), _src: path.relative(s.dir, f), _fmt: meta.format });
      console.error("ok", s.artistSlug, path.relative(s.dir, f), big.width + "x" + big.height);
    } catch (e) { console.error("skip", f, e.message); }
  }
}
// Drop near-duplicates (same title from both "Poster" and "Screens" folders keep both if orientation differs)
const file = path.join(root, "src/content/artworks.ts");
let ts = fs.readFileSync(file, "utf8");
const clean = out.map(({ _src, _fmt, ...a }) => a);
ts = ts.replace(/export const artworks: Artwork\[\] = [\s\S]*?\];\n/, `export const artworks: Artwork[] = ${JSON.stringify(clean, null, 2)};\n`);
fs.writeFileSync(file, ts);
console.error("wrote", clean.length, "artworks");
