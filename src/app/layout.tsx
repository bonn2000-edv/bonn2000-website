import type { Metadata, Viewport } from "next";
import { Cinzel, EB_Garamond, JetBrains_Mono } from "next/font/google";
import { PlayerBar } from "@/components/player/player-bar";
import { PlayerProvider, type PlayerTrack } from "@/components/player/player-provider";
import { Footer } from "@/components/site/footer";
import { SITE } from "@/config/site";
import { COVER_WIDTHS, getTracks, hasCoverImages } from "@/lib/content";
import { cn } from "@/lib/utils";
import "./globals.css";

// next/font lädt die Dateien beim Build und liefert sie selbst aus (keine Anfrage an Google zur Laufzeit)
const cinzel = Cinzel({ subsets: ["latin"], display: "swap", variable: "--font-cinzel" });
const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], display: "swap", variable: "--font-garamond" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-jetbrains" });

export const metadata: Metadata = {
  // Absolute URLs (Open Graph, canonical) nur mit NEXT_PUBLIC_SITE_URL, siehe DEPLOY.md
  ...(SITE.url && { metadataBase: new URL(SITE.url), alternates: { canonical: "/" } }),
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: "website", locale: "de_DE", siteName: SITE.name, title: SITE.name, description: SITE.description },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.description },
};

// viewport-fit=cover, damit env(safe-area-inset-bottom) die Player-Leiste über den Home-Indikator hebt
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0b0a08",
};

async function playerTracks(): Promise<PlayerTrack[]> {
  const tracks = await getTracks();
  return Promise.all(
    tracks.map(async (t) => ({
      slug: t.slug,
      titel: t.titel,
      soundcloudUrl: t.soundcloudUrl,
      bpm: t.bpm,
      coverSrc: (await hasCoverImages(t.slug)) ? `/covers/${t.slug}-${COVER_WIDTHS[0]}.webp` : undefined,
    })),
  );
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: Browser-Erweiterungen (z. B. LanguageTool) setzen Attribute auf <html>
    <html lang="de" className={cn(cinzel.variable, garamond.variable, jetbrains.variable)} suppressHydrationWarning>
      <body>
        <a
          href="#inhalt"
          className="smallcaps sr-only fixed left-4 top-4 z-50 bg-surface px-4 py-3 text-fg focus:not-sr-only"
        >
          Zum Inhalt springen
        </a>
        <PlayerProvider tracks={await playerTracks()}>
          {children}
          <Footer />
          <PlayerBar />
        </PlayerProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
