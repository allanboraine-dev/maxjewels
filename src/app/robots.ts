import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/format";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/products/", "/api/feeds/meta.csv"],
        disallow: ["/admin", "/api/admin/", "/api/payments/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
