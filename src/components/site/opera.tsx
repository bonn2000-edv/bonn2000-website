import { Inscription } from "@/components/inscription";
import { SurveyMark } from "@/components/ornaments";
import { PlayButton } from "@/components/player/play-button";
import { SITE } from "@/config/site";
import { COVER_WIDTHS, type Track } from "@/lib/content";
import { toRoman } from "@/lib/inscription";
import { ExternalLink } from "./external-link";
import { Missing } from "./missing";
import { SectionHeading } from "./section-heading";

export type OperaTrack = Track & { hasCover: boolean };

const SIZES = "(min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 100vw";
const srcSet = (slug: string, ext: string) => COVER_WIDTHS.map((w) => `/covers/${slug}-${w}.${ext} ${w}w`).join(", ");

function Cover({ track }: { track: OperaTrack }) {
  if (!track.hasCover) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-4 p-6 text-center">
        <SurveyMark className="size-8 text-line" />
        <Inscription text={track.titel} className="text-xl text-fg" />
        <Missing what={`Cover ${track.cover ?? `covers/${track.slug}.png`}`} className="text-xs" />
      </div>
    );
  }
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(track.slug, "avif")} sizes={SIZES} />
      <source type="image/webp" srcSet={srcSet(track.slug, "webp")} sizes={SIZES} />
      <img
        src={`/covers/${track.slug}-640.webp`}
        alt={`Cover von „${track.titel}“`}
        width={960}
        height={960}
        loading="lazy"
        decoding="async"
        className="block aspect-square w-full object-cover"
      />
    </picture>
  );
}

export function Opera({ tracks }: { tracks: OperaTrack[] }) {
  return (
    <section id="opera" aria-labelledby="opera-title" className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
      <SectionHeading id="opera-title" chapter={1} latin="Opera" german="Werke · alle Stücke" />
      {tracks.length ? (
        <ol className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((t, i) => (
            <li key={t.slug} className="space-y-5">
              <div className="frame-double p-3">
                <Cover track={t} />
              </div>
              <div className="space-y-1">
                <Inscription as="h3" text={t.titel} className="block text-2xl text-fg" />
                <p className="meta">
                  ANNO {toRoman(t.jahr)}
                  {t.bpm ? ` · ${t.bpm} BPM` : null}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <PlayButton source={i} label="Abspielen" context={t.titel} className="text-accent hover:text-accent-hot" />
                <ExternalLink href={t.soundcloudUrl} className="min-h-11 text-sm text-muted hover:text-fg">SoundCloud</ExternalLink>
                {t.spotifyUrl && (
                  <ExternalLink href={t.spotifyUrl} className="min-h-11 text-sm text-muted hover:text-fg">Spotify</ExternalLink>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="frame-double space-y-5 p-6 sm:p-10">
          <Missing what="Stücke in content/tracks.json" />
          <p className="max-w-prose text-muted">
            Bis die Liste steht, spielt der Player alle Stücke aus dem SoundCloud-Profil von BONN·2000.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <PlayButton source={null} label="Profil abspielen" className="text-accent hover:text-accent-hot" />
            <ExternalLink href={SITE.links.soundcloud} className="min-h-11 text-sm text-muted hover:text-fg">Profil auf SoundCloud</ExternalLink>
          </div>
        </div>
      )}
    </section>
  );
}
