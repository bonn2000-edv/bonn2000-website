// Widget-Ereignisse ohne React-Re-Render (PLAY_PROGRESS kommt bis zu 60-mal pro Sekunde)
export type PlayerEventDetail = {
  type: "play" | "pause" | "finish" | "seek" | "progress";
  positionMs?: number;
  /** 0–1 innerhalb des aktuellen Stücks */
  relative?: number;
  slug: string | null;
};

export const playerEvents = new EventTarget();

export function emitPlayerEvent(detail: PlayerEventDetail) {
  playerEvents.dispatchEvent(new CustomEvent<PlayerEventDetail>("player", { detail }));
}

export function onPlayerEvent(listener: (detail: PlayerEventDetail) => void) {
  const handler = (e: Event) => listener((e as CustomEvent<PlayerEventDetail>).detail);
  playerEvents.addEventListener("player", handler);
  return () => playerEvents.removeEventListener("player", handler);
}
