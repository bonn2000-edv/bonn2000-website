import { DeNobis } from "@/components/site/de-nobis";
import { Hero } from "@/components/site/hero";
import { Opera } from "@/components/site/opera";
import { Viae } from "@/components/site/viae";
import { getTextHtml, getTracks, hasCoverImages } from "@/lib/content";

export default async function Home() {
  const [tracks, claimHtml, aboutHtml] = await Promise.all([getTracks(), getTextHtml("claim"), getTextHtml("about")]);
  const opera = await Promise.all(tracks.map(async (t) => ({ ...t, hasCover: await hasCoverImages(t.slug) })));
  return (
    <main>
      <Hero claimHtml={claimHtml} firstSource={tracks.length ? 0 : null} />
      <Opera tracks={opera} />
      <DeNobis aboutHtml={aboutHtml} />
      <Viae />
    </main>
  );
}
