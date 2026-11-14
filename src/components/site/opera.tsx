import { BrandLogo } from "@/components/brand-logo";
import { Inscription } from "@/components/inscription";
import { SurveyMark } from "@/components/ornaments";
import { PlayButton } from "@/components/player/play-button";
import { SITE } from "@/config/site";
import { COVER_WIDTHS, type Track } from "@/lib/content";
import { ExternalLink } from "./external-link";
import { Missing } from "./missing";
import { Section } from "./section";

export type OperaTrack = Track & { hasCover: boolean };

const srcSet = (slug: string, ext: string) => COVER_WIDTHS.map((w) => `/covers/${slug}-${w}.${ext} ${w}w`).join(", ");

function Cover({ track, sizes, className }: { track: OperaTrack; sizes: string; className?: string }) {
  if (!track.hasCover) {
    return (
      <div className={`flex aspect-square flex-col items-center justify-center gap-4 p-4 text-center ${className ?? ""}`}>
        <SurveyMark className="size-8 text-line" />
        <Missing what={`Cover ${track.cover ?? `covers/${track.slug}.png`}`} className="text-xs" />
      </div>
    );
  }
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(track.slug, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(track.slug, "webp")} sizes={sizes} />
      <img
        src={`/covers/${track.slug}-640.webp`}
        alt={`Cover von „${track.titel}“`}
        width={960}
        height={960}
        loading="lazy"
        decoding="async"
        className={`block aspect-square w-full object-cover ${className ?? ""}`}
      />
    </picture>
  );
}

const linkClass = "smallcaps min-h-11 text-[0.9375rem] text-muted transition-colors hover:text-fg";

/** Das neueste Stück (erster Eintrag in tracks.json) groß, wie ein Plattencover im Regal ganz vorn */
function Feature({ track }: { track: OperaTrack }) {
  return (
    <article className="grid gap-8 sm:grid-cols-8 sm:gap-x-6">
      <div className="frame-double p-3 sm:col-span-4">
        <Cover track={track} sizes="(min-width: 48rem) 28vw, 90vw" />
      </div>
      <div className="flex flex-col justify-end gap-5 sm:col-span-4">
        <p className="gloss">Neuestes Stück</p>
        <Inscription as="h3" text={track.titel} className="block text-[1.75rem] leading-tight text-fg sm:text-4xl" />
        <p className="meta flex gap-4">
          <span>{track.jahr}</span>
          {track.bpm ? <span>{track.bpm} BPM</span> : null}
        </p>
        <PlayButton source={0} label="Abspielen" context={track.titel} variant="ring" />
        <div className="flex flex-wrap gap-x-6">
          <ExternalLink href={track.soundcloudUrl} className={linkClass}>SoundCloud</ExternalLink>
          {track.spotifyUrl && <ExternalLink href={track.spotifyUrl} className={linkClass}>Spotify</ExternalLink>}
        </div>
      </div>
    </article>
  );
}

/** Werkverzeichnis: alle Stücke als Zeilen auf Haarlinien */
function Catalogue({ tracks }: { tracks: OperaTrack[] }) {
  return (
    <ol className="mt-16 border-t border-line" aria-label="Alle Stücke">
      {tracks.map((t, i) => (
        <li key={t.slug} className="grid grid-cols-[3.25rem_1fr_auto] items-center gap-x-4 border-b border-line py-3 sm:grid-cols-[3.5rem_4rem_1fr_6rem_auto]">
          <div className="hidden sm:block">
            {t.hasCover ? (
              <Cover track={t} sizes="56px" className="size-14" />
            ) : (
              // zu klein für den Platzhaltertext: gestricheltes Feld in derselben Sprache wie <Missing>
              <span className="block size-14 border border-dashed border-line" title={`[[FEHLT: Cover ${t.cover ?? `covers/${t.slug}.png`}]]`}>
                <span className="sr-only">[[FEHLT: Cover]]</span>
              </span>
            )}
          </div>
          <span className="meta tabular-nums">{t.jahr}</span>
          <Inscription text={t.titel} className="block min-w-0 text-base leading-snug tracking-[0.16em] text-fg sm:text-lg sm:tracking-[0.22em]" />
          <span className="meta hidden tabular-nums sm:block">{t.bpm ? `${t.bpm} BPM` : ""}</span>
          <PlayButton source={i} label="Abspielen" context={t.titel} className="justify-self-end text-sm" />
        </li>
      ))}
    </ol>
  );
}

/** Ohne tracks.json: das ganze SoundCloud-Profil tritt als Release auf, mit der Medaille als Cover */
function ProfileFeature() {
  return (
    // Die Medaille steht schon groß im Hero; hier nur klein als „Cover“ des Profils
    <article className="grid grid-cols-[6rem_1fr] items-center gap-x-5 gap-y-8 sm:grid-cols-[8rem_1fr] sm:gap-x-8">
      <div className="frame-double p-3">
        <BrandLogo alt="" sizes="(min-width: 40rem) 8rem, 6rem" className="block aspect-square w-full" />
      </div>
      <div className="min-w-0">
        <p className="gloss">Auf SoundCloud</p>
        <Inscription as="h3" text="Alle Stücke" className="mt-1 block text-[1.5rem] leading-tight text-fg sm:text-4xl" />
      </div>
      <div className="col-span-2 flex flex-col gap-5">
        <p className="max-w-[40ch] text-muted">Der Player spielt das ganze Profil von BONN·2000, ein Stück nach dem anderen.</p>
        <PlayButton source={null} label="Profil abspielen" variant="ring" />
        <ExternalLink href={SITE.links.soundcloud} className={linkClass}>Profil auf SoundCloud</ExternalLink>
        <Missing what="Stücke in content/tracks.json" className="self-start text-xs" />
      </div>
    </article>
  );
}

export function Opera({ tracks }: { tracks: OperaTrack[] }) {
  return (
    <Section id="opera" latin="Opera" german="Werke">
      {tracks.length ? (
        <>
          <Feature track={tracks[0]} />
          <Catalogue tracks={tracks} />
        </>
      ) : (
        <ProfileFeature />
      )}
    </Section>
  );
}
