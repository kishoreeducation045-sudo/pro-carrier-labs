import { notFound } from "next/navigation";
import Navbar from "@/components/marketing/Navbar";
import Footer from "@/components/marketing/Footer";
import { createAdminClient } from "@/lib/supabase/server";
import WorkshopEnrollButton from "./WorkshopEnrollButton";
import { Clock, CheckCircle2, Shield, Users, Award } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface CurriculumModule {
  title?: string;
  description?: string;
  duration_minutes?: number;
}

const STANDARD_WORKSHOP_AGENDA: CurriculumModule[] = [
  {
    title: "AI Basics Made Simple",
    description: "Understand how AI tools work in plain English — no coding or tech background needed.",
  },
  {
    title: "Save Time on Daily Work",
    description: "Use AI for emails, documents, presentations, research, and everyday tasks.",
  },
  {
    title: "Career Growth & Extra Income",
    description: "Practical ways to apply AI skills at your job, freelancing, or side projects.",
  },
  {
    title: "Live Walkthrough & Q&A",
    description: "Step-by-step live demo, ready-to-use templates, and answers to all your questions.",
  },
];

export default async function WorkshopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const adminSupabase = await createAdminClient();

  const { data: workshop } = await adminSupabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!workshop) {
    notFound();
  }

  const features = Array.isArray(workshop.features) ? workshop.features : [];
  const curriculum = STANDARD_WORKSHOP_AGENDA;
  const originalPrice = workshop.original_price_inr || 2999;
  const discount = Math.round(
    ((originalPrice - workshop.price_inr) / originalPrice) * 100
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-page)", color: "var(--text-primary)" }}>
      <Navbar />

      <main className="workshop-main-container" style={{ maxWidth: 1200, margin: "0 auto", padding: "8.5rem 1.5rem 6rem" }}>
        {/* Workshop Hero Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.2fr 0.8fr",
            gap: "3.5rem",
            alignItems: "start",
            marginBottom: "4rem",
          }}
          className="course-detail-grid"
        >
          {/* Left Column: Info & Curriculum */}
          <div>
            <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem" }}>
              <span
                style={{
                  background: "var(--accent-blue-soft)",
                  border: "1px solid var(--accent-blue-border)",
                  color: "var(--accent-blue-text)",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  padding: "0.3rem 0.75rem",
                  borderRadius: 9999,
                  textTransform: "uppercase",
                }}
              >
                {workshop.category || "Live Workshop"}
              </span>
              <span
                style={{
                  background: "var(--accent-green-soft)",
                  color: "var(--accent-green)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  padding: "0.3rem 0.75rem",
                  borderRadius: 9999,
                }}
              >
                ● Interactive Live Masterclass
              </span>
            </div>

            <h1 style={{ fontSize: "clamp(2rem, 3.5vw, 2.75rem)", fontWeight: 900, margin: "0 0 1rem", letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
              {workshop.title}
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "1.125rem", lineHeight: 1.6, margin: "0 0 2rem" }}>
              {workshop.headline || workshop.description}
            </p>

            {/* Quick Meta Strip */}
            <div
              style={{
                display: "flex",
                gap: "2rem",
                padding: "1.25rem",
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                boxShadow: "var(--shadow-sm)",
                borderRadius: 14,
                marginBottom: "2.5rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Clock size={18} color="var(--accent-blue)" />
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Duration</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>
                    {workshop.course_duration_hours} Hours Live
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Users size={18} color="var(--accent-gold)" />
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Audience</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>
                    {workshop.difficulty_level || "All Professionals"}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Award size={18} color="var(--accent-green)" />
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Format</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>
                    Live on Zoom + WhatsApp Community
                  </div>
                </div>
              </div>
            </div>

            {/* What You'll Learn / Features */}
            <div style={{ marginBottom: "3rem" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 1.25rem", color: "var(--text-primary)" }}>
                What&apos;s Included in this Workshop
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                {features.map((feat: string, i: number) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      boxShadow: "var(--shadow-sm)",
                      borderRadius: 12,
                      padding: "1rem",
                    }}
                  >
                    <CheckCircle2 size={18} color="var(--accent-green)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.9375rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Curriculum breakdown */}
            {curriculum.length > 0 && (
              <div>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 1.25rem", color: "var(--text-primary)" }}>
                  Workshop Agenda & Modules
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {curriculum.map((mod: CurriculumModule, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        boxShadow: "var(--shadow-sm)",
                        borderRadius: 12,
                        padding: "1rem 1.25rem",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "1rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <span style={{ background: "var(--accent-blue-soft)", color: "var(--accent-blue-text)", width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8125rem", fontWeight: 800, flexShrink: 0 }}>
                          #{idx + 1}
                        </span>
                        <div>
                          <p style={{ color: "var(--text-primary)", fontWeight: 700, margin: 0, fontSize: "0.9375rem" }}>
                            {mod.title}
                          </p>
                          {mod.description && (
                            <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.8125rem" }}>
                              {mod.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <span style={{ color: "var(--text-muted)", fontSize: "0.8125rem", flexShrink: 0 }}>
                        {mod.duration_minutes ? `${mod.duration_minutes}m` : "Live"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Pricing & Enrollment Card */}
          <div style={{ position: "sticky", top: 100 }}>
            <div
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 20,
                padding: "2rem",
                boxShadow: "var(--shadow-md)",
              }}
            >
              {/* Price Row */}
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "2.5rem", fontWeight: 900, color: "var(--text-primary)" }}>
                  ₹{workshop.price_inr}
                </span>
                <span style={{ fontSize: "1.25rem", color: "var(--text-muted)", textDecoration: "line-through" }}>
                  ₹{originalPrice}
                </span>
                {discount > 0 && (
                  <span
                    style={{
                      background: "var(--accent-green-soft)",
                      color: "var(--accent-green)",
                      fontSize: "0.875rem",
                      fontWeight: 800,
                      padding: "0.25rem 0.625rem",
                      borderRadius: 9999,
                    }}
                  >
                    {discount}% OFF
                  </span>
                )}
              </div>

              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: "0 0 1.5rem" }}>
                One-time ticket for live workshop access & all bonus materials.
              </p>

              {/* Enroll Button with Direct Student Registration */}
              <WorkshopEnrollButton
                workshopId={workshop.id}
                workshopTitle={workshop.title}
                price={workshop.price_inr}
              />

              {/* Trust Indicators */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                  marginTop: "1.5rem",
                  paddingTop: "1.5rem",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  <Shield size={16} color="var(--accent-green)" />
                  <span>100% Satisfaction Guarantee</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <style>{`
        @media (max-width: 1024px) {
          .course-detail-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
        }
        @media (max-width: 640px) {
          .workshop-main-container {
            padding-top: 6.5rem !important;
            padding-left: 1rem !important;
            padding-right: 1rem !important;
          }
        }
      `}</style>

      <Footer />
    </div>
  );
}
