import { BrandLogo } from "@/components/brand-logo";
import { Inscription } from "@/components/inscription";
import { PlayButton } from "@/components/player/play-button";
import { SurveyMark } from "@/components/ornaments";
import { SITE } from "@/config/site";
import { toRoman } from "@/lib/inscription";
import { ExternalLink } from "./external-link";
import { HeroScene } from "./hero-scene";
import { Missing } from "./missing";

const LINKS = [
  { href: SITE.links.soundcloud, label: "SoundCloud" },
  { href: SITE.links.spotify, label: "Spotify" },
  { href: SITE.links.instagram, label: "Instagram" },
];

/** Signaturmoment: die Medaille steigt über dem Voxel-Meer auf, das auf die Musik reagiert */
export function Hero({ claimHtml, firstSource }: { claimHtml: string | null; firstSource: number | null }) {
  return (
    <section
      aria-label="BONN·2000"
      className="relative isolate flex min-h-[calc(100svh-var(--player-h)-env(safe-area-inset-bottom))] flex-col overflow-hidden px-6 md:px-10"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_42%,color-mix(in_srgb,var(--bg)_85%,transparent)_0%,transparent_100%)]"
      />
      <SurveyMark className="absolute bottom-3 left-3 size-5 text-line opacity-50 sm:size-7" />

      <header className="mx-auto flex w-full max-w-[1280px] items-center justify-center pt-3 sm:justify-between sm:pt-6">
        <Inscription text={`Anno ${toRoman(SITE.year)}`} className="hidden text-xs text-meta sm:block" />
        <nav aria-label="BONN·2000 im Netz">
          <ul className="smallcaps flex flex-wrap justify-center gap-x-6 text-[0.9375rem] sm:gap-x-8">
            {LINKS.map((l) => (
              <li key={l.label}>
                <ExternalLink href={l.href} icon={false} className="min-h-11 text-muted transition-colors hover:text-fg">
                  {l.label}
                </ExternalLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center pb-[6svh] pt-4 text-center">
        <h1>
          <BrandLogo priority sizes="(min-width: 40rem) 19rem, 52vw" className="size-[clamp(11rem,52vw,19rem)]" />
        </h1>
        <div className="pool richtext mt-6 max-w-[30ch] text-xl italic text-fg sm:mt-8 sm:text-2xl">
          {claimHtml ? <div dangerouslySetInnerHTML={{ __html: claimHtml }} /> : <Missing what="Claim in content/texte/claim.md" />}
        </div>
        <PlayButton source={firstSource} label="Hören" variant="ring" className="pool mt-8" />
      </div>

      {/* Statischer Erstzustand: Logo auf --bg; die WebGL-Szene lädt dahinter nach.
          Im Quelltext am Ende, damit der Schalter „Bewegung aus“ nach Navigation und „Hören“ fokussiert wird */}
      <HeroScene />
    </section>
  );
}
