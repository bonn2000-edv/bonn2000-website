"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { VoxelArc, type VoxelArcHandle, type VoxelArcProps, type VoxelSignal } from "@/components/react-bits/voxel-arc";
import { usePlayer } from "@/components/player/player-provider";
import { AUDIO_MAPPING, toVoxelValues } from "@/config/audio-mapping";
import { audioSignal } from "@/lib/audio-signal";

/** "var(--bg)" → "#0b0a08": THREE.Color versteht keine CSS-Variablen, die Tokens bleiben so die einzige Quelle */
function resolveCssColor(value: string): string {
  const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!name) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || value;
}

export type VoxelSceneProps = Omit<VoxelArcProps, "children" | "signal"> & {
  /** reagiert auf die Musik im Player (Audio-Maps, BPM-Puls oder Ruhe-Fallback) */
  audio?: boolean;
  /** eigener Signal-Eingang, z. B. für die Demo im Styleguide */
  driver?: VoxelSignal;
  /** Horizont auf kleinen Bildschirmen (dort steht der Hero-Inhalt tiefer) */
  horizonSmall?: number;
};

/** Kleine Bildschirme: weniger Voxel und geringere Pixeldichte schonen Akku und GPU */
function deviceDefaults() {
  const small = window.matchMedia("(max-width: 40rem)").matches;
  return { small, density: small ? 0.6 : 1, dpr: Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2) };
}

const between = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t;
const audioDriver: VoxelSignal = { sample: (now) => toVoxelValues(audioSignal.sample(now)) };

/** Voxel Arc mit Markenvorgaben. Nur clientseitig laden (siehe VoxelScene). */
export default function VoxelSceneClient({
  color = "var(--bronze)",
  accentColor = "var(--accent-hot)",
  backgroundColor = "var(--bg)",
  grain = 0.35,
  interactive = true,
  audio = false,
  driver,
  horizonSmall,
  ...rest
}: VoxelSceneProps) {
  const [{ small, ...device }] = useState(deviceDefaults);
  const arcRef = useRef<VoxelArcHandle>(null);
  const { tracks } = usePlayer();
  const colors = useMemo(
    () => ({
      color: resolveCssColor(color),
      accentColor: resolveCssColor(accentColor),
      backgroundColor: resolveCssColor(backgroundColor),
    }),
    [color, accentColor, backgroundColor],
  );

  // Kick → Welle an leicht variierender Stelle
  useEffect(() => {
    if (!audio) return;
    audioSignal.attach(tracks);
    const r = AUDIO_MAPPING.ripple;
    return audioSignal.onKick((strength) =>
      arcRef.current?.ripple(between(r.x, Math.random()), between(r.y, Math.random()), between(r.strength, strength)),
    );
  }, [audio, tracks]);

  return (
    <VoxelArc
      ref={arcRef}
      {...device}
      {...rest}
      horizon={small && horizonSmall !== undefined ? horizonSmall : rest.horizon}
      {...colors}
      grain={grain}
      interactive={interactive}
      signal={driver ?? (audio ? audioDriver : undefined)}
    />
  );
}
