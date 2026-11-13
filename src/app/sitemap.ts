import type { MetadataRoute } from "next";
import { SITE } from "@/config/site";

// output: "export" verlangt die ausdrückliche Angabe
export const dynamic = "force-static";

// Ohne NEXT_PUBLIC_SITE_URL gibt es keine absoluten Adressen; die Sitemap bleibt dann leer
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE.url) {
    console.warn("sitemap: NEXT_PUBLIC_SITE_URL fehlt, sitemap.xml bleibt leer");
    return [];
  }
  return ["", "/impressum", "/datenschutz"].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "monthly", priority: p ? 0.3 : 1 }));
}
