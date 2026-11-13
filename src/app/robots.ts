import type { MetadataRoute } from "next";
import { SITE } from "@/config/site";

// output: "export" verlangt die ausdrückliche Angabe
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(SITE.url && { sitemap: `${SITE.url}/sitemap.xml` }),
  };
}
