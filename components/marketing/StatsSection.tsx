"use client";
import { useEffect, useRef, useState } from "react";
import { Trophy, Users, TrendingUp, Clock } from "lucide-react";

interface Stat {
  value: string;
  label: string;
}

interface StatsSectionProps {
  stat1?: Partial<Stat>;
  stat2?: Partial<Stat>;
  stat3?: Partial<Stat>;
  stat4?: Partial<Stat>;
}

const DEFAULTS: Stat[] = [
  { value: "12K+", label: "Professionals Trained Across India" },
  { value: "150+", label: "Corporate AI Workshops Delivered" },
  { value: "4.9★", label: "Average Rating from Students" },
  { value: "10 hrs / wk", label: "Avg Time Saved After Class" },
];

const ICONS = [
  <Users key="users" size={22} />,
  <Trophy key="trophy" size={22} />,
  <TrendingUp key="trending" size={22} />,
  <Clock key="clock" size={22} />,
];

function AnimatedStat({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  const [display, setDisplay] = useState("0");
  const ref = useRef<HTMLDivElement>(null);
  const animated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !animated.current) {
          animated.current = true;
          const numValue = parseFloat(value.replace(/[^0-9.]/g, ""));
          const suffix = value.replace(/[0-9.,\s]/g, "");
          if (isNaN(numValue)) {
            setDisplay(value);
            return;
          }
          let start = 0;
          const steps = 60;
          const increment = numValue / steps;
          const timer = setInterval(() => {
            start += increment;
            if (start >= numValue) {
              setDisplay(value);
              clearInterval(timer);
            } else {
              const formatted =
                numValue > 999
                  ? (start / 1000).toFixed(1) + "K"
                  : Math.floor(start).toString();
              setDisplay(formatted + (numValue > 999 ? "+" : suffix));
            }
          }, 25);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div
      ref={ref}
      className="stat-card"
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 16,
        padding: "2rem",
        textAlign: "center",
        boxShadow: "var(--shadow-sm)",
        transition: "all 0.2s",
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--accent-blue-border)";
        (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)";
        (e.currentTarget as HTMLElement).style.boxShadow = "var(--shadow-md)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border-subtle)";
        (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLElement).style.boxShadow = "var(--shadow-sm)";
      }}
    >
      <div
        className="stat-icon-wrapper"
        style={{
          width: 48,
          height: 48,
          background: "var(--accent-blue-soft)",
          border: "1px solid var(--accent-blue-border)",
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 1rem",
          color: "var(--accent-blue)",
        }}
      >
        {icon}
      </div>
      <p
        style={{
          fontSize: "clamp(1.5rem, 3.5vw, 2.25rem)",
          fontWeight: 900,
          color: "var(--accent-blue)",
          margin: "0 0 0.25rem",
          letterSpacing: "-0.02em",
        }}
      >
        {display}
      </p>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: 0 }}>{label}</p>
    </div>
  );
}

export default function StatsSection({ stat1, stat2, stat3, stat4 }: StatsSectionProps) {
  const stats = [stat1, stat2, stat3, stat4].map((s, i) => ({
    value: s?.value || DEFAULTS[i].value,
    label: s?.label || DEFAULTS[i].label,
  }));

  return (
    <section className="stats-section-wrap" style={{ padding: "5rem 1.5rem" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          className="stats-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1.5rem",
          }}
        >
          {stats.map((stat, i) => (
            <AnimatedStat key={i} value={stat.value} label={stat.label} icon={ICONS[i]} />
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 640px) {
          .stats-section-wrap {
            padding: 3rem 1rem !important;
          }
          .stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.85rem !important;
          }
          .stat-card {
            padding: 1.25rem 0.75rem !important;
          }
          .stat-icon-wrapper {
            width: 40px !important;
            height: 40px !important;
            margin-bottom: 0.75rem !important;
          }
        }
        @media (max-width: 360px) {
          .stats-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
