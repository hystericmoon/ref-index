import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    // Signed-in areas have nothing to show a crawler. Everything public, the data feeds included, stays open.
    rules: { userAgent: "*", allow: "/", disallow: ["/library", "/curate", "/auth/", "/api/", "/sign-in"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
