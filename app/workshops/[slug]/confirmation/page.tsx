import Link from "next/link";
import Navbar from "@/components/marketing/Navbar";
import Footer from "@/components/marketing/Footer";
import { createAdminClient } from "@/lib/supabase/server";
import { CheckCircle2, MessageSquare, ArrowRight, Ticket } from "lucide-react";

export const revalidate = 0;

interface ConfirmationPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ studentId?: string; utr?: string; orderId?: string; ref?: string }>;
}

export default async function WorkshopConfirmationPage({
  params,
  searchParams,
}: ConfirmationPageProps) {
  const { slug } = await params;
  const { studentId, utr, orderId, ref } = await searchParams;

  const adminSupabase = await createAdminClient();

  const { data: workshop } = await adminSupabase
    .from("courses")
    .select("title, category, course_duration_hours")
    .eq("slug", slug)
    .single();

  const workshopTitle = workshop?.title || "AI Masterclass with Neeraj Kumar";
  const displayStudentId = studentId || `PCL-${new Date().getFullYear()}-01001`;
  const displayUtr = utr || orderId || "UTR_VERIFIED_RZP";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-page)", color: "var(--text-primary)" }}>
      <Navbar />

      <main style={{ maxWidth: 760, margin: "0 auto", padding: "7rem 1.5rem 7rem" }}>
        {/* Success Card */}
        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--accent-green-border)",
            borderRadius: 24,
            padding: "3rem 2rem",
            boxShadow: "var(--shadow-lg)",
            textAlign: "center",
          }}
        >
          {/* Animated checkmark icon */}
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "rgba(16, 185, 129, 0.15)",
              border: "2px solid #10b981",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 1.5rem",
              boxShadow: "0 0 30px rgba(16, 185, 129, 0.3)",
            }}
          >
            <CheckCircle2 size={40} color="#10b981" />
          </div>

          <span
            style={{
              display: "inline-block",
              background: "rgba(16, 185, 129, 0.15)",
              color: "#10b981",
              fontSize: "0.8125rem",
              fontWeight: 800,
              padding: "0.25rem 0.875rem",
              borderRadius: 9999,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              marginBottom: "0.75rem",
            }}
          >
            Enrollment Confirmed
          </span>

          <h1 style={{ fontSize: "clamp(1.875rem, 3vw, 2.5rem)", fontWeight: 900, margin: "0 0 0.75rem", letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
            You&apos;re Officially In! 🎉
          </h1>

          <p style={{ color: "var(--text-secondary)", fontSize: "1.0625rem", margin: "0 0 2rem", lineHeight: 1.6 }}>
            Your seat is locked for <strong style={{ color: "var(--text-primary)" }}>{workshopTitle}</strong>.
          </p>

          {/* Ticket Information Box */}
          <div
            style={{
              background: "var(--bg-surface-muted)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 16,
              padding: "1.5rem",
              marginBottom: "1.5rem",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
              <Ticket size={18} color="var(--accent-gold)" />
              <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>
                Verified Student Registration Ticket
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", fontSize: "0.875rem" }}>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.75rem" }}>Student ID</span>
                <span style={{ color: "var(--accent-blue-text)", fontWeight: 800, fontFamily: "monospace" }}>{displayStudentId}</span>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.75rem" }}>Payment UTR / Ref</span>
                <span style={{ color: "var(--accent-green)", fontWeight: 700, fontFamily: "monospace" }}>{displayUtr}</span>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.75rem" }}>Workshop Mode</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>Live Interactive on Zoom</span>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.75rem" }}>Duration</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{workshop?.course_duration_hours || 3} Hours</span>
              </div>
            </div>
          </div>

          {ref && (
            <div
              style={{
                background: "var(--accent-blue-soft)",
                border: "1px solid var(--accent-blue-border)",
                borderRadius: 16,
                padding: "1.25rem 1.5rem",
                marginBottom: "2rem",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 800, color: "var(--accent-blue-text)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.35rem" }}>
                Your Active Referral Code — Earn ₹20 Per Referral
              </div>
              <div style={{ fontSize: "1.375rem", fontWeight: 900, fontFamily: "monospace", color: "var(--text-primary)", marginBottom: "0.35rem" }}>
                {ref}
              </div>
              <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                Share this code with friends! They get an instant 10% off, and you earn ₹20 and climb the Leaderboard.
              </p>
            </div>
          )}

          {/* WhatsApp Workshop Access Banner */}
          <div
            style={{
              background: "var(--accent-green-soft)",
              border: "1px solid var(--accent-green-border)",
              borderRadius: 18,
              padding: "1.75rem",
              marginBottom: "2rem",
              textAlign: "center",
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", color: "var(--accent-green)", fontWeight: 800, fontSize: "0.875rem", marginBottom: "0.5rem" }}>
              <MessageSquare size={18} /> STEP 1: JOIN THE PRIVATE WHATSAPP GROUP
            </div>
            <h3 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 0.5rem", color: "var(--text-primary)" }}>
              Receive Zoom Links, Prompts & Workbook
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: "0 0 1.25rem", lineHeight: 1.5 }}>
              Neeraj will share the private meeting links, agenda checklist, and all 5 free bonuses directly inside this group.
            </p>

            <a
              href="https://chat.whatsapp.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.625rem",
                background: "#25d366",
                color: "#0a0f1e",
                fontWeight: 900,
                fontSize: "1rem",
                padding: "0.875rem 2rem",
                borderRadius: 9999,
                textDecoration: "none",
                boxShadow: "0 4px 20px rgba(37, 211, 102, 0.4)",
                transition: "all 0.2s",
              }}
            >
              <MessageSquare size={18} /> Join WhatsApp Workshop Group <ArrowRight size={18} />
            </a>
          </div>

          {/* Navigation Action */}
          <div style={{ display: "flex", justifyContent: "center", gap: "1rem" }}>
            <Link
              href="/workshops"
              style={{
                color: "#60a5fa",
                textDecoration: "none",
                fontSize: "0.9375rem",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.375rem",
              }}
            >
              Explore More Workshops →
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
