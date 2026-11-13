import Image from "next/image";
import { PlayButton } from "@/components/player/play-button";
import { SurveyMark } from "@/components/ornaments";
import { VoxelScene } from "@/components/voxel-scene";
import { SITE } from "@/config/site";
import { toRoman } from "@/lib/inscription";
import logo from "../../../content/brand/logo.svg";
import { ExternalLink } from "./external-link";
import { Missing } from "./missing";

const LINKS = [
  { href: SITE.links.soundcloud, label: "SoundCloud" },
  { href: SITE.links.spotify, label: "Spotify" },
  { href: SITE.links.instagram, label: "Instagram" },
];

export function Hero({ claimHtml, firstSource }: { claimHtml: string | null; firstSource: number | null }) {
  const tagline = `Acid Techno · ANNO ${toRoman(SITE.year)}`;
  return (
    <section
      aria-label="BONN·2000"
      className="relative isolate flex min-h-[calc(100svh-var(--player-h)-env(safe-area-inset-bottom))] flex-col overflow-hidden px-6"
    >
      {/* Statischer Erstzustand: Logo auf --bg; die WebGL-Szene lädt dahinter nach */}
      <VoxelScene className="absolute inset-0 -z-20" horizon={0.68} audio />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_42%,color-mix(in_srgb,var(--bg)_85%,transparent)_0%,transparent_100%)]"
      />
      <SurveyMark className="absolute bottom-3 left-3 size-5 text-line opacity-50 sm:size-7" />
      <SurveyMark className="absolute bottom-3 right-3 size-5 text-line opacity-50 sm:size-7" />

      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center pt-3 sm:justify-between sm:pt-6">
        <p className="meta hidden sm:block">{tagline}</p>
        <nav aria-label="BONN·2000 im Netz">
          <ul className="meta flex flex-wrap justify-center gap-x-5 sm:gap-x-7">
            {LINKS.map((l) => (
              <li key={l.label}>
                <ExternalLink href={l.href} className="min-h-11 hover:text-fg">
                  {l.label}
                </ExternalLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center pb-[6svh] pt-4 text-center">
        <h1>
          <Image src={logo} alt="BONN·2000" loading="eager" fetchPriority="high" className="size-[clamp(11rem,52vw,19rem)]" />
        </h1>
        <p className="meta mt-5 sm:hidden">{tagline}</p>
        <div className="richtext mt-5 max-w-md text-lg text-fg sm:mt-7 sm:text-xl">
          {claimHtml ? <div dangerouslySetInnerHTML={{ __html: claimHtml }} /> : <Missing what="Claim in content/texte/claim.md" />}
        </div>
        <PlayButton
          source={firstSource}
          label="Hören"
          className="inscription mt-7 min-h-12 bg-accent px-9 text-sm text-bg shadow-[0_0_32px_-8px_var(--accent)] transition-colors hover:bg-accent-hot"
        />
      </div>
    </section>
  );
}
