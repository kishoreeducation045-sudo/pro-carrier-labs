import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://www.procareerlab.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/workshops", "/workshops/", "/contact", "/privacy", "/terms", "/refund-policy"],
        disallow: ["/admin/", "/api/", "/auth/", "/login", "/signup"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
