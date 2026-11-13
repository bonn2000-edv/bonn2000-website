"use client";

import dynamic from "next/dynamic";

// WebGL-Szene erst im Browser nachladen; bis dahin bleibt der Container in --bg stehen
export const VoxelScene = dynamic(() => import("./voxel-scene-client"), { ssr: false });
