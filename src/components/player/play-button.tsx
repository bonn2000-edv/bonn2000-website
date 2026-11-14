"use client";

import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePlayer } from "./player-provider";

type PlayButtonProps = {
  /** Index in tracks; null = ganzes SoundCloud-Profil */
  source: number | null;
  /** sichtbare Beschriftung im Ruhezustand, z. B. „Hören“ oder „Abspielen“ */
  label: string;
  /** nur für Screenreader angehängt, z. B. der Stücktitel */
  context?: string;
  /** "ring": Kreis wie die grünen Punkte der Medaille (Hauptaktion); "text": schlicht für Listen */
  variant?: "ring" | "text";
  className?: string;
};

/** Lädt ein Stück in den Player; ohne Einwilligung holt die Leiste den Fokus */
export function PlayButton({ source, label, context, variant = "text", className }: PlayButtonProps) {
  const { current, playing, play, pause, consent } = usePlayer();
  const active = consent && current === source && playing;
  const icon = active ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4 translate-x-px" aria-hidden="true" />;
  const text = (
    <>
      {active ? "Pause" : label}
      {context && <span className="sr-only">: {context}</span>}
    </>
  );

  if (variant === "ring") {
    return (
      <button
        type="button"
        onClick={() => (active ? pause() : play(source))}
        className={cn("group inline-flex min-h-14 items-center gap-4 text-left", className)}
      >
        <span
          className={cn(
            // dunkel gefüllt und leicht leuchtend wie die Achse im Logo: bleibt über den hellen Wellen lesbar
            "flex size-14 shrink-0 items-center justify-center rounded-full border bg-bg text-accent shadow-[0_0_28px_-6px_var(--accent)] transition-[background-color,color,border-color] group-hover:bg-accent group-hover:text-bg",
            active ? "border-accent-hot text-accent-hot" : "border-accent",
          )}
        >
          {icon}
        </span>
        <span className="inscription text-sm text-fg transition-colors [text-shadow:0_0_14px_var(--bg),0_0_4px_var(--bg)] group-hover:text-accent">{text}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => (active ? pause() : play(source))}
      className={cn("inline-flex min-h-11 items-center justify-center gap-2 text-accent transition-colors hover:text-accent-hot", className)}
    >
      {icon}
      {text}
    </button>
  );
}
