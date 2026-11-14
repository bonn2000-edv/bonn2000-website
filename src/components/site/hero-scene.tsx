"use client";

import { useState } from "react";
import { VoxelScene } from "@/components/voxel-scene";

/**
 * Voxel-Szene des Hero mit Schalter zum Anhalten der Bewegung (WCAG 2.2.2: dauerhaft bewegte Inhalte
 * brauchen eine Pause). Bei prefers-reduced-motion steht die Szene ohnehin still, der Schalter entfällt.
 */
export function HeroScene() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <VoxelScene className="absolute inset-0 -z-20" horizon={0.68} horizonSmall={0.8} audio paused={paused} />
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        className="smallcaps absolute bottom-1 right-2 z-10 inline-flex min-h-11 items-center px-2 text-[0.8125rem] text-muted transition-colors hover:text-fg motion-reduce:hidden sm:right-4"
      >
        {paused ? "Bewegung an" : "Bewegung aus"}
      </button>
    </>
  );
}
