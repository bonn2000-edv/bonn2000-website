import { DeNobis } from "@/components/site/de-nobis";
import { Hero } from "@/components/site/hero";
import { Opera } from "@/components/site/opera";
import { Viae } from "@/components/site/viae";
import { SITE } from "@/config/site";
import { getTextHtml, getTracks, hasCoverImages } from "@/lib/content";

// Strukturierte Daten nur mit belegten Angaben (BRIEF.md und Selbstbeschreibung der Band)
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  name: SITE.name,
  description: SITE.description,
  genre: ["Techno", "Acid", "Psytrance"],
  ...(SITE.url && { url: SITE.url }),
  sameAs: Object.values(SITE.links),
};

export default async function Home() {
  const [tracks, claimHtml, aboutHtml] = await Promise.all([getTracks(), getTextHtml("claim"), getTextHtml("about")]);
  const opera = await Promise.all(tracks.map(async (t) => ({ ...t, hasCover: await hasCoverImages(t.slug) })));
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero claimHtml={claimHtml} firstSource={tracks.length ? 0 : null} />
      {/* Ziel des Sprunglinks: der Hero enthält nur Navigation und „Hören“ */}
      <div id="inhalt" />
      <Opera tracks={opera} />
      <DeNobis aboutHtml={aboutHtml} />
      <Viae />
    </main>
  );
}
