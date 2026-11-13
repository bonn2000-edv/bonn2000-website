import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Reine statische Dateien (out/), keine Server-Funktionen
  output: "export",
  images: { unoptimized: true },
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

export default nextConfig;
