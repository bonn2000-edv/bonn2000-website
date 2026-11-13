"use client";

import { useMemo } from "react";
import { VoxelArc, type VoxelArcProps } from "@/components/react-bits/voxel-arc";

/** "var(--bg)" → "#0b0a08": THREE.Color versteht keine CSS-Variablen, die Tokens bleiben so die einzige Quelle */
function resolveCssColor(value: string): string {
  const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!name) return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || value;
}

export type VoxelSceneProps = Omit<VoxelArcProps, "children">;

/** Voxel Arc mit Markenvorgaben. Nur clientseitig laden (siehe VoxelScene). */
export default function VoxelSceneClient({
  color = "var(--bronze)",
  accentColor = "var(--accent-hot)",
  backgroundColor = "var(--bg)",
  grain = 0.35,
  interactive = true,
  ...rest
}: VoxelSceneProps) {
  const colors = useMemo(
    () => ({
      color: resolveCssColor(color),
      accentColor: resolveCssColor(accentColor),
      backgroundColor: resolveCssColor(backgroundColor),
    }),
    [color, accentColor, backgroundColor],
  );
  return <VoxelArc {...rest} {...colors} grain={grain} interactive={interactive} />;
}
