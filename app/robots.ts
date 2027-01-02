import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/account", "/auth", "/search", "/api/", "/messages", "/team"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
