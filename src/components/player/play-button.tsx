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
  className?: string;
};

/** Lädt ein Stück in den Player; ohne Einwilligung holt die Leiste den Fokus */
export function PlayButton({ source, label, context, className }: PlayButtonProps) {
  const { current, playing, play, toggle, consent } = usePlayer();
  const active = consent && current === source && playing;
  return (
    <button
      type="button"
      onClick={() => (active ? toggle() : play(source))}
      className={cn("inline-flex min-h-11 items-center justify-center gap-2", className)}
    >
      {active ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
      {active ? "Pause" : label}
      {context && <span className="sr-only">: {context}</span>}
    </button>
  );
}
