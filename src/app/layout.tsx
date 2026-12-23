import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/shell/site-header";
import { SiteFooter } from "@/components/shell/site-footer";
import "./globals.css";

// Geneva (a system font, see globals.css) comes first; these embedded faces are the fallback everywhere else.
const archivo = localFont({ src: "./fonts/Archivo.woff2", variable: "--font-archivo", weight: "100 900", display: "swap", declarations: [{ prop: "font-stretch", value: "62% 125%" }] });
const grotesk = localFont({
  src: [
    { path: "./fonts/SpaceGrotesk-400.woff2", weight: "400" },
    { path: "./fonts/SpaceGrotesk-500.woff2", weight: "500" },
  ],
  variable: "--font-space-grotesk",
  display: "swap",
});
const plexMono = localFont({ src: "./fonts/IBMPlexMono.woff2", variable: "--font-plex-mono", weight: "400", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "World Peace Goes Public",
    template: "%s · World Peace Goes Public",
  },
  description:
    "What if peace went public? People, knowledge, technology and resources coming together to build positive peace: collect, experiment, realise.",
};

export const viewport: Viewport = {
  themeColor: "#f1ebdd",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${grotesk.variable} ${plexMono.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ivory focus:px-3 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
