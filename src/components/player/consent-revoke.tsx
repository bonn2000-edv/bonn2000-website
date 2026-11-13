"use client";

import { usePlayer } from "./player-provider";

/** Widerruf der Player-Einwilligung im Footer; ohne Einwilligung nur ein Hinweis */
export function ConsentRevoke({ className, idleClassName }: { className?: string; idleClassName?: string }) {
  const { consent, revokeConsent } = usePlayer();
  if (!consent) return <span className={idleClassName}>SoundCloud nicht geladen</span>;
  return (
    <button type="button" onClick={revokeConsent} className={className}>
      SoundCloud-Einwilligung widerrufen
    </button>
  );
}
