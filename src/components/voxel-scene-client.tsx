"use client";

import { useMemo, useState } from "react";
import { VoxelArc, type VoxelArcProps } from "@/components/react-bits/voxel-arc";

/** "var(--bg)" → "#0b0a08": THREE.Color versteht keine CSS-Variablen, die Tokens bleiben so die einzige Quelle */
function resolveCssColor(value: string): string {
  const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!name) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || value;
}

export type VoxelSceneProps = Omit<VoxelArcProps, "children">;

/** Kleine Bildschirme: weniger Voxel und geringere Pixeldichte schonen Akku und GPU */
function deviceDefaults() {
  const small = window.matchMedia("(max-width: 40rem)").matches;
  return { density: small ? 0.6 : 1, dpr: Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2) };
}

/** Voxel Arc mit Markenvorgaben. Nur clientseitig laden (siehe VoxelScene). */
export default function VoxelSceneClient({
  color = "var(--bronze)",
  accentColor = "var(--accent-hot)",
  backgroundColor = "var(--bg)",
  grain = 0.35,
  interactive = true,
  ...rest
}: VoxelSceneProps) {
  const [device] = useState(deviceDefaults);
  const colors = useMemo(
    () => ({
      color: resolveCssColor(color),
      accentColor: resolveCssColor(accentColor),
      backgroundColor: resolveCssColor(backgroundColor),
    }),
    [color, accentColor, backgroundColor],
  );
  return <VoxelArc {...device} {...rest} {...colors} grain={grain} interactive={interactive} />;
}
