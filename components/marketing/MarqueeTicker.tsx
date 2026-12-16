"use client";
import { useEffect, useRef } from "react";

interface MarqueeTickerProps {
  items?: string[];
}

const DEFAULT_ITEMS = [
  "🎁 5 free bonuses worth ₹23,500+",
  "👥 12,000+ professionals trained across India",
  "⭐ 4.9 / 5 from 15k+ reviews",
  "🔥 Seats almost full!",
  "⏰ Limited time pricing — enroll before it's gone",
  "🏆 ₹2.4 Cr+ client revenue unlocked using AI",
  "📈 8x avg LinkedIn profile-view growth in 30 days",
];

export default function MarqueeTicker({ items = DEFAULT_ITEMS }: MarqueeTickerProps) {
  const doubled = [...items, ...items];

  return (
    <div
      style={{
        background: "linear-gradient(90deg, #ffc609 0%, #ffda48 50%, #ffc609 100%)",
        overflow: "hidden",
        padding: "0.45rem 0 0.55rem",
        position: "relative",
        borderTop: "1px solid #10100f",
        borderBottom: "2px solid #10100f",
      }}
      className="marquee-container"
    >
      <div
        style={{
          display: "flex",
          width: "max-content",
          animation: "marquee 35s linear infinite",
        }}
      >
        {doubled.map((item, i) => (
          <span
            key={i}
            style={{
              display: "inline-flex",
              alignItems: "center",
              whiteSpace: "nowrap",
              fontSize: "0.8125rem",
              fontWeight: 800,
              letterSpacing: "0.02em",
              color: "#10100f",
              padding: "0 1.75rem",
              gap: "0.5rem",
            }}
            className="marquee-item"
          >
            {item}
            <span style={{ color: "rgba(16, 16, 15, 0.5)", marginLeft: "1.25rem", fontWeight: 900 }}>•</span>
          </span>
        ))}
      </div>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "4px",
          background:
            "repeating-linear-gradient(-45deg, #10100f 0px, #10100f 6px, #ffc609 6px, #ffc609 12px)",
        }}
      />
      <style jsx>{`
        @media (max-width: 640px) {
          .marquee-container {
            padding: 0.35rem 0 0.45rem !important;
          }
          .marquee-item {
            font-size: 0.75rem !important;
            padding: 0 1.25rem !important;
          }
        }
      `}</style>
    </div>
  );
}
