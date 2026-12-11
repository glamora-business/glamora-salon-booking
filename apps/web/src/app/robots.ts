import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/business", "/account", "/admin", "/api/", "/auth/", "/login", "/signup", "/reset-password"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
