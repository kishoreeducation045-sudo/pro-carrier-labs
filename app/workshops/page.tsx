import Link from "next/link";
import Navbar from "@/components/marketing/Navbar";
import Footer from "@/components/marketing/Footer";
import { createAdminClient } from "@/lib/supabase/server";
import { Clock, ArrowRight, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface WorkshopItem {
  id: string;
  slug: string;
  title: string;
  headline?: string;
  description: string;
  category?: string;
  price_inr: number;
  original_price_inr?: number;
  course_duration_hours: number;
  features?: string[];
  status: string;
}

export default async function WorkshopsCatalogPage() {
  const adminSupabase = await createAdminClient();

  const { data: rawWorkshops } = await adminSupabase
    .from("courses")
    .select("*")
    .eq("status", "published")
    .order("order_index", { ascending: true });

  const workshops = (rawWorkshops || []) as WorkshopItem[];

  const { data: settings } = await adminSupabase
    .from("site_settings")
    .select("key, value");

  const settingsMap = Object.fromEntries(
    (settings ?? []).map((s: { key: string; value: string }) => [s.key, s.value])
  );

  let tickerItems: string[] | undefined;
  try {
    tickerItems = settingsMap.ticker_items ? JSON.parse(settingsMap.ticker_items) : undefined;
  } catch {
    tickerItems = undefined;
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-page)", color: "var(--text-primary)" }}>
      <Navbar tickerItems={tickerItems} />

      <main className="workshops-page-main" style={{ maxWidth: 1280, margin: "0 auto", padding: "8.5rem 1.5rem 6rem" }}>
        {/* Header */}
        <div style={{ textAlign: "center", maxWidth: 800, margin: "0 auto 4rem" }}>
          <span
            style={{
              background: "var(--accent-blue-soft)",
              border: "1px solid var(--accent-blue-border)",
              color: "var(--accent-blue-text)",
              fontSize: "0.8125rem",
              fontWeight: 800,
              padding: "0.375rem 1rem",
              borderRadius: 9999,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              display: "inline-block",
              marginBottom: "1rem",
            }}
          >
            PROCAREERLABS LIVE WORKSHOPS
          </span>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)", fontWeight: 900, margin: "0 0 1rem", letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
            Live, Hands-On <span style={{ color: "var(--accent-blue)" }}>AI & Career</span> Workshops
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "1.125rem", lineHeight: 1.6, margin: 0 }}>
            Join over 12,000+ working professionals in high-intensity masterclasses. Practical workflows, pre-built prompt vaults, and live mentorship.
          </p>
        </div>

        {/* Workshops Grid */}
        <div className="workshops-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))", gap: "2rem" }}>
          {workshops.map((workshop) => {
            const features = Array.isArray(workshop.features) ? workshop.features : [];
            const originalPrice = workshop.original_price_inr || 2999;
            const discount = Math.round(((originalPrice - workshop.price_inr) / originalPrice) * 100);

            return (
              <div
                key={workshop.id}
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 20,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "all 0.25s ease",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div>
                  <div
                    style={{
                      background: "var(--bg-surface-subtle)",
                      padding: "2rem",
                      borderBottom: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                      <span
                        style={{
                          background: "var(--accent-gold-soft)",
                          border: "1px solid var(--accent-gold-border)",
                          color: "var(--accent-gold)",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          padding: "0.25rem 0.625rem",
                          borderRadius: 9999,
                        }}
                      >
                        {workshop.category || "Artificial Intelligence"}
                      </span>
                      <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.375rem" }}>
                        <Clock size={14} /> {workshop.course_duration_hours} Hours
                      </span>
                    </div>

                    <h2 style={{ fontSize: "1.375rem", fontWeight: 800, margin: "0 0 0.5rem", color: "var(--text-primary)" }}>
                      {workshop.title}
                    </h2>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.9375rem", margin: 0, lineHeight: 1.5 }}>
                      {workshop.headline || workshop.description}
                    </p>
                  </div>

                  <div style={{ padding: "2rem" }}>
                    <div style={{ marginBottom: "1.5rem" }}>
                      <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>
                        What you get in this workshop:
                      </p>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                        {features.slice(0, 4).map((feat, idx) => (
                          <li key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                            <CheckCircle2 size={16} color="var(--accent-green)" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div style={{ padding: "0 2rem 2rem" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", marginBottom: "1.25rem" }}>
                    <span style={{ fontSize: "1.875rem", fontWeight: 900, color: "var(--text-primary)" }}>
                      ₹{workshop.price_inr}
                    </span>
                    {workshop.original_price_inr && (
                      <span style={{ fontSize: "1rem", color: "var(--text-muted)", textDecoration: "line-through" }}>
                        ₹{workshop.original_price_inr}
                      </span>
                    )}
                    {discount > 0 && (
                      <span style={{ background: "var(--accent-green-soft)", color: "var(--accent-green)", fontSize: "0.75rem", fontWeight: 800, padding: "0.2rem 0.5rem", borderRadius: 9999 }}>
                        {discount}% OFF
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/workshops/${workshop.slug}`}
                    style={{
                      width: "100%",
                      background: "var(--accent-blue)",
                      color: "#fff",
                      padding: "0.9375rem",
                      borderRadius: 12,
                      fontWeight: 700,
                      fontSize: "0.9375rem",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.5rem",
                      boxShadow: "var(--shadow-sm)",
                      transition: "all 0.2s",
                    }}
                  >
                    View Workshop & Enroll <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <style>{`
        @media (max-width: 640px) {
          .workshops-page-main {
            padding-top: 6.5rem !important;
            padding-left: 1rem !important;
            padding-right: 1rem !important;
          }
          .workshops-grid {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
        }
      `}</style>

      <Footer />
    </div>
  );
}
