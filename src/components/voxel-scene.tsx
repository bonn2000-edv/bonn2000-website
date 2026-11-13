"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { VoxelSceneProps } from "./voxel-scene-client";

const VoxelSceneClient = dynamic(() => import("./voxel-scene-client"), { ssr: false });

/**
 * WebGL-Szene erst laden, wenn die Seite steht und der Browser Luft hat: Das statische Logo auf --bg
 * erscheint sofort, three.js und der Szenenaufbau blockieren weder erstes Bild noch erste Eingabe.
 */
export function VoxelScene(props: VoxelSceneProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => setReady(true);
    const schedule = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(start, { timeout: 2500 });
      else timer = setTimeout(start, 1200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  return ready ? <VoxelSceneClient {...props} /> : null;
}
