import type { Metadata } from "next";
import Link from "next/link";
import { artists, artworks, artworksByArtist } from "@/content/artworks";
import { Gallery } from "@/components/art/gallery";
import { ArtCredit, ArtImage } from "@/components/art/art-image";
import { EmptyState } from "@/components/ui/layout-bits";
import { TechStudies } from "@/components/art/tech-studies";

export const metadata: Metadata = { title: "The art collection" };

export default function ArtPage() {
  const lead = artworksByArtist("nicolas-bets");
  const hero = lead.find((a) => a.width > a.height) ?? lead[0] ?? artworks[0];
  return (
    <>
      <header className="relative isolate flex min-h-[78svh] items-end overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 kenburns">
            <ArtImage art={hero} seed="art" priority />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        </div>
        <div className="wrap pb-12 pt-32">
          <p className="eyebrow mb-4">The collection</p>
          <h1 className="display text-[clamp(3rem,10vw,9rem)] leading-[0.88]">
            Art carries <span className="text-signal">the story.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ivory-dim">
            The visual identity of World Peace Goes Public is not designed — it is curated. Two exhibitions, two voices, on every page of the platform.
          </p>
          <ArtCredit art={hero} className="mt-8" />
        </div>
      </header>

      {artists.map((ar, i) => {
        const works = artworksByArtist(ar.slug);
        return (
          <section key={ar.slug} className="wrap py-16 sm:py-24">
            <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-end">
              <div>
                <p className="eyebrow mb-3">{i === 0 ? "Lead artist" : "Artist"} · {ar.exhibition}</p>
                <h2 className="display text-[clamp(2.6rem,7vw,6rem)] leading-[0.9]">
                  <Link href={`/art/${ar.slug}`} className="hover:text-signal">{ar.name}</Link>
                </h2>
              </div>
              <div>
                <p className="max-w-xl text-ivory-dim">{ar.bio}</p>
                <Link href={`/art/${ar.slug}`} className="mt-4 inline-block font-mono text-[0.7rem] uppercase tracking-[0.12em] text-signal hover:text-ivory">
                  {works.length} works · artist page →
                </Link>
              </div>
            </div>
            {works.length ? (
              <Gallery items={works} showArtist={false} />
            ) : (
              <EmptyState title="Works are being installed" body="The files for this exhibition are being prepared. Check back shortly." />
            )}
          </section>
        );
      })}

      <section className="wrap py-16 sm:py-24">
        <p className="eyebrow mb-3">Generative studies</p>
        <h2 className="display mb-3 max-w-3xl text-[clamp(2rem,4.5vw,3.4rem)]">The same technologies that scale conflict can scale peace.</h2>
        <p className="mb-8 max-w-2xl text-ivory-dim">Four interactive studies, one per field. Move your pointer through them: each responds the way its technology does.</p>
        <TechStudies />
      </section>
    </>
  );
}
