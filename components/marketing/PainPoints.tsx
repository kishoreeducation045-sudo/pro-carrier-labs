"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

const PAIN_POINTS = [
  "I feel stuck in my 9-to-5 with no side income",
  "I don't know how to use AI tools practically",
  "My LinkedIn profile gets zero views",
  "I want to upskill but don't know where to start",
  "I'm scared AI will replace my job",
  "I want to earn more without switching careers",
  "I spend hours on tasks AI could do in minutes",
  "I don't have a technical background",
  "I want to build a personal brand online",
  "I want to be more productive at work",
];

interface PainPointsProps {
  badge?: string;
  title?: string;
  subtitle?: string;
  items?: string[];
}

export default function PainPoints({
  badge,
  title,
  subtitle,
  items,
}: PainPointsProps = {}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const displayItems = Array.isArray(items) && items.length > 0 ? items : PAIN_POINTS;
  const displayBadge = badge || "Does This Sound Like You?";
  const displayTitle = title || "Click everything that applies to you";
  const displaySubtitle = subtitle || "Tap the cards below to see how many you relate to.";

  const toggle = (i: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <section
      className="pain-points-section"
      style={{
        padding: "5rem 1.5rem",
        background: "var(--bg-page-alt)",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <span
            style={{
              display: "inline-block",
              background: "var(--accent-blue-soft)",
              border: "1px solid var(--accent-blue-border)",
              color: "var(--accent-blue-text)",
              fontSize: "0.8125rem",
              fontWeight: 700,
              padding: "0.375rem 1rem",
              borderRadius: 9999,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              marginBottom: "1rem",
            }}
          >
            {displayBadge}
          </span>
          <h2
            style={{
              fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)",
              fontWeight: 800,
              color: "var(--text-primary)",
              margin: "0 0 0.75rem",
              letterSpacing: "-0.02em",
            }}
          >
            {displayTitle}
          </h2>
          <p style={{ color: "var(--text-secondary)", margin: 0 }}>
            {selected.size > 0
              ? `You selected ${selected.size} — this masterclass solves all of them.`
              : displaySubtitle}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.875rem",
            justifyContent: "center",
            marginBottom: "2.5rem",
          }}
        >
          {displayItems.map((point, i) => {
            const isSelected = selected.has(i);
            return (
              <button
                key={i}
                onClick={() => toggle(i)}
                className="pain-point-chip"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.75rem 1.25rem",
                  borderRadius: 9999,
                  border: `1px solid ${isSelected ? "var(--accent-blue)" : "var(--border-subtle)"}`,
                  background: isSelected ? "var(--accent-blue-soft)" : "var(--bg-surface)",
                  color: isSelected ? "var(--accent-blue-text)" : "var(--text-secondary)",
                  fontWeight: isSelected ? 600 : 500,
                  fontSize: "0.9375rem",
                  cursor: "pointer",
                  boxShadow: "var(--shadow-sm)",
                  transition: "all 0.2s ease",
                  textAlign: "left",
                  maxWidth: "100%",
                  wordBreak: "break-word",
                  whiteSpace: "normal",
                }}
              >
                {isSelected && <CheckCircle2 size={16} color="var(--accent-blue)" />}
                {point}
              </button>
            );
          })}
        </div>

        {selected.size >= 3 && (
          <div
            style={{
              textAlign: "center",
              background: "var(--bg-surface)",
              border: "1px solid var(--accent-blue-border)",
              boxShadow: "var(--shadow-md)",
              borderRadius: 16,
              padding: "1.5rem",
              animation: "fade-up 0.4s ease",
            }}
          >
            <p style={{ color: "var(--text-primary)", fontWeight: 700, fontSize: "1.125rem", margin: "0 0 0.5rem" }}>
              🎯 This masterclass was built for you!
            </p>
            <p style={{ color: "var(--text-secondary)", margin: "0 0 1rem" }}>
              Neeraj addresses every single one of these in 3 hours.
            </p>
            <Link
              href="/workshops"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "#1e6fff",
                color: "#fff",
                fontWeight: 700,
                padding: "0.875rem 2rem",
                borderRadius: 9999,
                textDecoration: "none",
                transition: "all 0.2s",
              }}
            >
              Reserve My Seat Now →
            </Link>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 640px) {
          .pain-points-section {
            padding: 3.5rem 1rem !important;
          }
          .pain-point-chip {
            padding: 0.6rem 0.95rem !important;
            font-size: 0.875rem !important;
            border-radius: 12px !important;
          }
        }
      `}</style>
    </section>
  );
}
