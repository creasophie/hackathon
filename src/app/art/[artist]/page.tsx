import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { artists, artworksByArtist } from "@/content/artworks";
import { Gallery } from "@/components/art/gallery";
import { ArtCredit, ArtImage } from "@/components/art/art-image";
import { EmptyState } from "@/components/ui/layout-bits";

export function generateStaticParams() {
  return artists.map((a) => ({ artist: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/art/[artist]">): Promise<Metadata> {
  const { artist } = await params;
  const a = artists.find((x) => x.slug === artist);
  return { title: a ? `${a.name} — art` : "Artist" };
}

export default async function ArtistPage({ params }: PageProps<"/art/[artist]">) {
  const { artist } = await params;
  const a = artists.find((x) => x.slug === artist);
  if (!a) notFound();
  const works = artworksByArtist(a.slug);
  const hero = works.find((w) => w.width > w.height) ?? works[0];
  const others = artists.filter((x) => x.slug !== a.slug);
  return (
    <>
      <header className="relative isolate flex min-h-[70svh] items-end overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 kenburns">
            <ArtImage art={hero} seed={a.slug} priority />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
        </div>
        <div className="wrap pb-12 pt-32">
          <p className="eyebrow mb-4">
            <Link href="/art" className="hover:text-ivory">The collection</Link> · {a.exhibition}
          </p>
          <h1 className="display text-[clamp(3.2rem,12vw,10rem)] leading-[0.86]">{a.name}</h1>
          <p className="mt-6 max-w-xl text-lg text-ivory-dim">{a.bio}</p>
          {hero ? (
            <div className="mt-6 flex gap-1.5" aria-hidden>
              {hero.palette.map((c) => <span key={c} className="h-2 w-10 rounded-full" style={{ background: c }} />)}
            </div>
          ) : null}
          <ArtCredit art={hero} className="mt-6" />
        </div>
      </header>
      <section className="wrap py-14 sm:py-20">
        {works.length ? <Gallery items={works} showArtist={false} /> : <EmptyState title="Works are being installed" body="The files for this exhibition are being prepared." />}
      </section>
      {others.length ? (
        <section className="wrap pb-10">
          <p className="eyebrow mb-3">Also in the collection</p>
          <div className="flex flex-wrap gap-6">
            {others.map((o) => (
              <Link key={o.slug} href={`/art/${o.slug}`} className="display text-4xl hover:text-signal">{o.name} →</Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
