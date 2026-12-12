import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Only the API is blocked. App/auth pages are linked from public pages;
      // blocking them would let Google list bare "blocked" URLs. Instead they
      // redirect signed-out crawlers to /login, which is noindex, and the
      // dashboard layout itself is noindex.
      disallow: ["/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
