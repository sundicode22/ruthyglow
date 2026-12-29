import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Private pages use a noindex tag instead of a block here: a blocked page can still be listed by its link.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: ["/", "/api/uploads/"], disallow: ["/api/", "/admin"] }, sitemap: `${siteUrl}/sitemap.xml` };
}
