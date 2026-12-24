import type { MetadataRoute } from "next";
import { createPublicAdminClient } from "@/lib/supabase/server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.procareerlab.in";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/workshops`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const supabase = createPublicAdminClient();
    const { data: courses } = await supabase
      .from("courses")
      .select("slug, updated_at")
      .eq("status", "published");

    const workshopRoutes: MetadataRoute.Sitemap = (courses ?? []).map(
      (c: { slug: string; updated_at?: string | null }) => ({
        url: `${baseUrl}/workshops/${c.slug}`,
        lastModified: c.updated_at ? new Date(c.updated_at) : now,
        changeFrequency: "weekly",
        priority: 0.85,
      })
    );

    return [...staticRoutes, ...workshopRoutes];
  } catch {
    return staticRoutes;
  }
}
