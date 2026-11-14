"use client";

import Link from "next/link";
import { Pause, Play, SkipForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { toInscription } from "@/lib/inscription";
import { SITE } from "@/config/site";
import { onPlayerEvent } from "@/lib/player-events";
import { usePlayer, widgetSrc } from "./player-provider";

const iconButton =
  "flex size-11 shrink-0 items-center justify-center border border-line text-fg transition-colors hover:border-accent hover:text-accent disabled:opacity-40 disabled:hover:border-line disabled:hover:text-fg";

/** Zwei-Klick-Lösung: Platzhalter mit Hinweis; erst der Klick lädt iframe und api.js */
function ConsentPrompt() {
  const { attention, grantConsent, tracks } = usePlayer();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (attention) buttonRef.current?.focus({ preventScroll: true });
  }, [attention]);
  const cover = tracks[0]?.coverSrc;
  return (
    <div className="flex w-full items-center gap-3 sm:gap-4">
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- statischer Export, Cover sind bereits optimiert
        <img src={cover} alt="" width={48} height={48} className="size-12 shrink-0 border border-line" />
      ) : (
        <BrandLogo alt="" sizes="48px" className="size-12 shrink-0 border border-line" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-tight text-fg">Hören über SoundCloud</p>
        <p id="sc-consent-note" className="mt-0.5 text-xs leading-snug text-muted">
          Der Player lädt erst nach dem Klick; dabei werden Daten an SoundCloud übertragen.{" "}
          <Link href="/datenschutz" className="underline decoration-line underline-offset-2 hover:text-fg">
            Datenschutz
          </Link>
        </p>
      </div>
      <button
        key={attention}
        ref={buttonRef}
        type="button"
        onClick={grantConsent}
        aria-label="SoundCloud-Player laden und abspielen"
        aria-describedby="sc-consent-note"
        className={`inscription min-h-11 shrink-0 border border-accent px-4 text-xs text-accent transition-colors hover:bg-accent hover:text-bg ${attention ? "attention" : ""}`}
      >
        Laden
      </button>
    </div>
  );
}

function SoundCloudFrame({ title }: { title: string }) {
  const { initial, attachWidget, sourceUrl } = usePlayer();
  // Quelle nur beim ersten Einbinden; Trackwechsel laufen über widget.load()
  const [src] = useState(() => widgetSrc(sourceUrl(initial.source), initial.autoPlay));
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => (ref.current ? attachWidget(ref.current) : undefined), [attachWidget]);
  return (
    <iframe
      ref={ref}
      src={src}
      title={`SoundCloud-Player: ${title}`}
      width="100%"
      height="20"
      allow="autoplay"
      scrolling="no"
      className="block h-5 w-full border-0"
    />
  );
}

function Controls() {
  const { status, apiReady, playing, play, pause, next, current, tracks, nowTitle, sourceUrl } = usePlayer();
  const title = current === null ? (nowTitle ?? "Alle Stücke") : tracks[current].titel;
  const ready = status === "ready";
  const canSkip = current === null || tracks.length > 1;
  const linkTarget = current === null ? SITE.links.soundcloud : sourceUrl(current);
  const failed = status === "error";
  // Kurz halten: Die Zeile hat auf dem iPhone SE nur gut 230 px, und der SoundCloud-Link muss immer ganz sichtbar bleiben
  const state = failed ? "nicht erreichbar" : status === "loading" ? "lädt …" : playing ? "läuft" : "pausiert";

  return (
    <div className="flex w-full flex-col justify-center gap-2 md:flex-row md:items-center md:gap-5">
      <div className="flex items-center gap-3 md:w-96 md:shrink-0">
        <button type="button" onClick={() => (playing ? pause() : play(current))} disabled={!ready} aria-label={playing ? "Pausieren" : "Abspielen"} className={iconButton}>
          {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        </button>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="inscription truncate text-sm text-fg">
            <span aria-hidden="true">{toInscription(title)}</span>
            <span className="sr-only">{title}</span>
          </p>
          <p className="meta flex items-center gap-3">
            {playing && (
              <span className="flex h-3 shrink-0 items-end gap-0.5" aria-hidden="true">
                {[0.6, 1, 0.45, 0.8].map((h, i) => (
                  <span key={i} className="w-0.5 bg-accent-hot motion-safe:animate-pulse" style={{ height: `${h * 100}%`, animationDelay: `${i * 150}ms` }} />
                ))}
              </span>
            )}
            <span className={`min-w-0 truncate ${playing ? "text-accent-hot" : ""}`}>
              {failed && <span className="sr-only">SoundCloud </span>}
              {state}
            </span>
            {/* Im Fehlerfall steht der Link vorn und liest sich als Satz: „SoundCloud nicht erreichbar“ */}
            <a
              href={linkTarget}
              target="_blank"
              rel="noopener noreferrer"
              className={`smallcaps shrink-0 text-[0.8125rem] normal-case text-muted underline decoration-line underline-offset-2 hover:text-fg ${failed ? "-order-1" : ""}`}
            >
              SoundCloud<span className="sr-only"> (neues Fenster)</span>
            </a>
          </p>
        </div>
        {/* Ohne erreichbaren Player ist „Weiter“ wirkungslos; der Platz geht an die Fehlermeldung */}
        {canSkip && !failed && (
          <button type="button" onClick={next} disabled={!ready} aria-label="Nächstes Stück" className={iconButton}>
            <SkipForward className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="bg-paper px-2 py-1 md:min-w-0 md:flex-1">
        {apiReady ? <SoundCloudFrame title={title} /> : <div className="h-5" />}
      </div>
    </div>
  );
}

/** Fortschritt im Stück als feine Säure-Linie; setzt nur die Transformation, kein React-Re-Render */
function ProgressLine() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      onPlayerEvent((d) => {
        const el = ref.current;
        if (!el) return;
        if (d.type === "finish") el.style.transform = "scaleX(0)";
        else if (typeof d.relative === "number") el.style.transform = `scaleX(${d.relative})`;
      }),
    [],
  );
  return <div ref={ref} aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 origin-left scale-x-0 bg-accent-hot" />;
}

/** Persistente Leiste am unteren Rand; die Musik läuft beim Scrollen und Seitenwechsel weiter */
export function PlayerBar() {
  const { consent } = usePlayer();
  return (
    <section aria-label="Player" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      {consent && <ProgressLine />}
      <div className="mx-auto flex h-[var(--player-h)] max-w-6xl items-center px-4 sm:px-6">
        {consent ? <Controls /> : <ConsentPrompt />}
      </div>
    </section>
  );
}
