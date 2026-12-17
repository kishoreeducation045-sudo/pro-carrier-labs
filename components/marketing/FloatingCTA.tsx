"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";

interface FloatingCTAProps {
  cohort?: {
    price_inr: number;
    seats_taken: number;
    max_seats: number;
  } | null;
}

export default function FloatingCTA({ cohort }: FloatingCTAProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const price = cohort?.price_inr ?? 299;
  const seatsLeft = cohort ? cohort.max_seats - cohort.seats_taken : 52;

  useEffect(() => {
    const onScroll = () => {
      if (!isDismissed && window.scrollY > 600) {
        setIsVisible(true);
      } else if (window.scrollY <= 600) {
        setIsVisible(false);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isDismissed]);

  if (isDismissed || !isVisible) return null;

  return (
    <div
      className="floating-cta-bar"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: "var(--bg-nav-scrolled)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderTop: "1px solid var(--border-subtle)",
        boxShadow: "var(--shadow-lg)",
        padding: "1rem 1.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        animation: "fade-up 0.3s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1, minWidth: 0 }}>
        <div>
          <p style={{ color: "var(--text-primary)", fontWeight: 700, margin: 0, fontSize: "clamp(0.8125rem, 2vw, 0.9375rem)" }}>
            Only{" "}
            <span style={{ color: "var(--accent-gold)" }}>{seatsLeft} seats left</span> at{" "}
            <span style={{ color: "var(--accent-blue)" }}>₹{price}</span>
          </p>
          <p className="floating-cta-sub" style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.75rem" }}>
            Price increases after seats fill
          </p>
        </div>
      </div>

      <Link
        href="/workshops"
        className="floating-cta-btn"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
          background: "var(--accent-gold-bg)",
          color: "#0f172a",
          fontWeight: 800,
          fontSize: "0.875rem",
          padding: "0.65rem 1.25rem",
          borderRadius: 9999,
          textDecoration: "none",
          whiteSpace: "nowrap",
          flexShrink: 0,
          boxShadow: "var(--shadow-sm)",
        }}
      >
        Enroll Now <ArrowRight size={15} />
      </Link>

      <button
        onClick={() => setIsDismissed(true)}
        style={{
          background: "none",
          border: "none",
          color: "var(--text-muted)",
          cursor: "pointer",
          padding: "0.25rem",
          flexShrink: 0,
        }}
        aria-label="Dismiss banner"
      >
        <X size={18} />
      </button>

      <style>{`
        @media (max-width: 480px) {
          .floating-cta-bar {
            padding: 0.65rem 0.85rem !important;
            gap: 0.5rem !important;
          }
          .floating-cta-btn {
            padding: 0.55rem 0.85rem !important;
            font-size: 0.8125rem !important;
          }
          .floating-cta-sub {
            display: none !important;
          }
        }
        @media (max-width: 360px) {
          .floating-cta-bar {
            padding: 0.5rem 0.65rem !important;
          }
          .floating-cta-btn {
            padding: 0.45rem 0.65rem !important;
            font-size: 0.75rem !important;
          }
        }
      `}</style>
    </div>
  );
}
