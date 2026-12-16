"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Shield } from "lucide-react";
import { getCountdown } from "@/lib/utils";

interface FeaturedCohortProps {
  cohort: {
    title: string;
    cohort_date: string;
    duration_hours: number;
    max_seats: number;
    seats_taken: number;
    price_inr: number;
    original_price_inr: number;
    zoom_link?: string;
  } | null;
}

function CountdownBox({ value, label }: { value: number; label: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.25rem",
      }}
    >
      <div
        className="countdown-digit-box"
        style={{
          background: "var(--accent-blue-soft)",
          border: "1px solid var(--accent-blue-border)",
          borderRadius: 12,
          padding: "1rem 1.15rem",
          fontWeight: 800,
          fontSize: "2rem",
          color: "var(--text-primary)",
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
          minWidth: 68,
          textAlign: "center",
        }}
      >
        {String(value).padStart(2, "0")}
      </div>
      <span style={{ color: "var(--text-muted)", fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        {label}
      </span>
    </div>
  );
}

const DEFAULT_COHORT_DATE = "2026-11-15T19:00:00.000Z";

export default function FeaturedCohort({ cohort }: FeaturedCohortProps) {
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: false });
  const targetDate = cohort?.cohort_date || DEFAULT_COHORT_DATE;

  useEffect(() => {
    function update() {
      setCountdown(getCountdown(targetDate));
    }
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const seatsLeft = cohort ? cohort.max_seats - cohort.seats_taken : 52;
  const seatsPercent = cohort ? (cohort.seats_taken / cohort.max_seats) * 100 : 48;
  const price = cohort?.price_inr ?? 299;
  const originalPrice = cohort?.original_price_inr ?? 2999;
  const discount = Math.round(((originalPrice - price) / originalPrice) * 100);

  return (
    <section
      style={{
        padding: "5rem 1.5rem",
        background: "var(--bg-page-alt)",
      }}
      className="featured-cohort-section"
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        {/* Section label */}
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "rgba(245,166,35,0.1)",
              border: "1px solid rgba(245,166,35,0.3)",
              color: "#f5a623",
              fontSize: "0.8125rem",
              fontWeight: 700,
              padding: "0.375rem 1rem",
              borderRadius: 9999,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              marginBottom: "1rem",
            }}
          >
            🔥 Featured Live Workshop
          </span>
          <h2
            style={{
              fontSize: "clamp(1.75rem, 4vw, 3rem)",
              fontWeight: 800,
              color: "var(--text-primary)",
              margin: "1rem 0 0.5rem",
              letterSpacing: "-0.02em",
            }}
          >
            {cohort?.title ?? "AI Masterclass with Neeraj Kumar"}
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: 0 }}>
            Reserve your seat before it sells out
          </p>
        </div>

        {/* Main workshop card */}
        <div
          className="featured-cohort-card"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 20,
            padding: "2.5rem",
            boxShadow: "var(--shadow-md)",
          }}
        >
          {/* Countdown */}
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "1rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
              {countdown.expired ? "Workshop has started" : "Workshop starts in"}
            </p>
            <div className="countdown-wrap" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.85rem", flexWrap: "wrap" }}>
              <CountdownBox value={countdown.days} label="Days" />
              <div className="countdown-colon" style={{ color: "#1e6fff", fontSize: "1.75rem", fontWeight: 800, alignSelf: "flex-start", paddingTop: "0.75rem" }}>:</div>
              <CountdownBox value={countdown.hours} label="Hours" />
              <div className="countdown-colon" style={{ color: "#1e6fff", fontSize: "1.75rem", fontWeight: 800, alignSelf: "flex-start", paddingTop: "0.75rem" }}>:</div>
              <CountdownBox value={countdown.minutes} label="Mins" />
              <div className="countdown-colon" style={{ color: "#1e6fff", fontSize: "1.75rem", fontWeight: 800, alignSelf: "flex-start", paddingTop: "0.75rem" }}>:</div>
              <CountdownBox value={countdown.seconds} label="Secs" />
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: "var(--border-subtle)", marginBottom: "2rem" }} />

          {/* Pricing & Seats */}
          <div
            className="cohort-meta-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1.5rem",
              marginBottom: "2rem",
            }}
          >
            {/* Price */}
            <div>
              <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem", fontWeight: 600, margin: "0 0 0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Investment</p>
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.75rem", flexWrap: "wrap" }}>
                <span style={{ fontSize: "clamp(2rem, 4vw, 2.5rem)", fontWeight: 900, color: "var(--text-primary)" }}>₹{price}</span>
                <span style={{ fontSize: "1rem", color: "var(--text-muted)", textDecoration: "line-through" }}>₹{originalPrice}</span>
                <span style={{ background: "var(--accent-green-soft)", border: "1px solid var(--accent-green-border)", color: "var(--accent-green)", fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.5rem", borderRadius: 9999 }}>
                  {discount}% OFF
                </span>
              </div>
            </div>

            {/* Seats */}
            <div>
              <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem", fontWeight: 600, margin: "0 0 0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Seats Left: <span style={{ color: seatsLeft < 20 ? "var(--accent-red)" : "var(--accent-gold)" }}>{seatsLeft}</span>
              </p>
              <div style={{ width: "100%", height: 8, background: "var(--bg-surface-muted)", borderRadius: 9999, overflow: "hidden", marginTop: "0.5rem" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${seatsPercent}%`,
                    background: "linear-gradient(90deg, var(--accent-blue), var(--accent-gold-bg))",
                    borderRadius: 9999,
                    transition: "width 0.6s ease",
                  }}
                />
              </div>
              <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "0.375rem" }}>
                {Math.round(seatsPercent)}% seats taken
              </p>
            </div>
          </div>

          {/* CTA */}
          <Link
            href="/workshops"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
              background: "var(--accent-blue)",
              color: "#fff",
              fontWeight: 800,
              fontSize: "1.125rem",
              padding: "1.125rem",
              borderRadius: 12,
              textDecoration: "none",
              boxShadow: "var(--shadow-sm)",
              transition: "all 0.2s",
              marginBottom: "1rem",
              textAlign: "center",
            }}
          >
            Reserve My Seat — ₹{price} Only
            <ArrowRight size={20} />
          </Link>

          <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.8125rem", margin: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem" }}>
            <Shield size={14} />
            Secure checkout · UPI, Cards, Netbanking accepted
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 640px) {
          .featured-cohort-section {
            padding: 3.5rem 1rem !important;
          }
          .featured-cohort-card {
            padding: 1.35rem 1rem !important;
            border-radius: 18px !important;
          }
          .countdown-wrap {
            gap: 0.35rem !important;
          }
          .countdown-digit-box {
            min-width: 52px !important;
            padding: 0.65rem 0.5rem !important;
            font-size: 1.35rem !important;
            border-radius: 10px !important;
          }
          .countdown-colon {
            font-size: 1.25rem !important;
            padding-top: 0.4rem !important;
          }
          .cohort-meta-grid {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
        }
        @media (max-width: 380px) {
          .countdown-wrap {
            gap: 0.25rem !important;
          }
          .countdown-colon {
            display: none !important;
          }
          .countdown-digit-box {
            min-width: 44px !important;
            padding: 0.5rem 0.35rem !important;
            font-size: 1.15rem !important;
          }
          .featured-cohort-card {
            padding: 1.15rem 0.75rem !important;
          }
        }
      `}</style>
    </section>
  );
}
