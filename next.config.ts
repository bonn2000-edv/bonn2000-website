import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const DEFAULT_PAGE_EXTENSIONS = ["tsx", "ts", "jsx", "js"];

export default function nextConfig(phase: string): NextConfig {
  return {
    // Reine statische Dateien (out/), keine Server-Funktionen
    output: "export",
    images: { unoptimized: true },
    // Seiten namens page.dev.tsx (z. B. /styleguide) gibt es nur im Entwicklungsserver
    pageExtensions:
      phase === PHASE_DEVELOPMENT_SERVER ? ["dev.tsx", ...DEFAULT_PAGE_EXTENSIONS] : DEFAULT_PAGE_EXTENSIONS,
    // cacheComponents/partialPrefetching (create-next-app-Vorgabe) aktivieren PPR,
    // das mit output: "export" nicht funktioniert
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
