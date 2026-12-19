import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { formatGoogleDriveUrl } from "@/lib/utils";

export interface InstructorStat {
  value: string;
  label: string;
}

export interface InstructorSectionProps {
  badge?: string;
  name?: string;
  bio?: string;
  imageUrl?: string;
  credentials?: string[];
  stats?: InstructorStat[];
  ctaText?: string;
  ctaLink?: string;
}

const DEFAULT_CREDENTIALS = [
  "LinkedIn Top Voice with 150K+ followers",
  "Built 9+ AI-powered workflows used daily by enterprise teams",
  "Featured speaker at 150+ corporate AI workshops",
  "Helped 500+ professionals land jobs & promotions using AI + LinkedIn",
  "10+ years of training experience in tech & people skills",
];

const DEFAULT_STATS: InstructorStat[] = [
  { value: "12K+", label: "Trained" },
  { value: "150+", label: "Workshops" },
  { value: "4.9★", label: "Avg Rating" },
];

export default function InstructorSection({
  badge,
  name,
  bio,
  imageUrl,
  credentials,
  stats,
  ctaText,
  ctaLink,
}: InstructorSectionProps = {}) {
  const displayBadge = badge || "Your Instructor";
  const displayName = name || "Meet Neeraj Kumar";
  const displayBio =
    bio ||
    "Neeraj Kumar is India's leading AI & LinkedIn growth strategist. He has trained over 12,000 working professionals across the country to leverage AI tools and LinkedIn to build income streams — without writing a single line of code.";
  const displayImage = formatGoogleDriveUrl((imageUrl || "").trim() || "/neeraj-suit.jpg");
  const isExternalImage =
    displayImage.startsWith("http://") || displayImage.startsWith("https://");
  const displayCredentials = credentials && credentials.length > 0 ? credentials : DEFAULT_CREDENTIALS;
  const displayStats = stats && stats.length > 0 ? stats : DEFAULT_STATS;
  const displayCtaText = ctaText || "Learn from Neeraj";
  const displayCtaLink = ctaLink || "/workshops";

  return (
    <section
      id="instructor"
      className="instructor-section-wrap"
      style={{
        padding: "5rem 1.5rem",
        background: "var(--bg-page)",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <span
            style={{
              display: "inline-block",
              background: "var(--accent-gold-soft)",
              border: "1px solid var(--accent-gold-border)",
              color: "var(--accent-gold)",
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
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            {displayName}
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.5fr",
            gap: "4rem",
            alignItems: "center",
          }}
          className="instructor-grid"
        >
          {/* Photo */}
          <div style={{ position: "relative" }}>
            <div
              style={{
                borderRadius: 24,
                overflow: "hidden",
                border: "1px solid var(--border-subtle)",
                boxShadow: "var(--shadow-lg)",
              }}
            >
              {isExternalImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayImage}
                  alt={displayName}
                  width={500}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={{ width: "100%", height: "auto", display: "block", objectFit: "cover", aspectRatio: "5 / 6" }}
                />
              ) : (
                <Image
                  src={displayImage}
                  alt={displayName}
                  width={500}
                  height={600}
                  style={{ width: "100%", height: "auto", display: "block", objectFit: "cover" }}
                />
              )}
            </div>

            {/* Stats row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${Math.min(displayStats.length, 3)}, 1fr)`,
                gap: "0.75rem",
                marginTop: "1.5rem",
              }}
            >
              {displayStats.map((stat, i) => (
                <div
                  key={`${stat.label}-${i}`}
                  className="instructor-stat-box"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    boxShadow: "var(--shadow-sm)",
                    borderRadius: 12,
                    padding: "1rem",
                    textAlign: "center",
                  }}
                >
                  <p style={{ color: "var(--accent-blue)", fontWeight: 800, fontSize: "1.25rem", margin: 0 }}>
                    {stat.value}
                  </p>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", margin: 0 }}>{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bio */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <p style={{ color: "var(--text-secondary)", fontSize: "1.0625rem", margin: 0, lineHeight: 1.7, whiteSpace: "pre-line" }}>
              {displayBio}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {displayCredentials.map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                  }}
                >
                  <CheckCircle2 size={18} color="var(--accent-green)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ color: "var(--text-secondary)", fontSize: "0.9375rem", lineHeight: 1.6 }}>{item}</span>
                </div>
              ))}
            </div>

            <Link
              href={displayCtaLink}
              className="instructor-cta-btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.625rem",
                background: "var(--accent-blue)",
                color: "#fff",
                fontWeight: 700,
                fontSize: "1rem",
                padding: "1rem 2rem",
                borderRadius: 9999,
                textDecoration: "none",
                alignSelf: "flex-start",
                boxShadow: "var(--shadow-sm)",
                transition: "all 0.2s",
              }}
            >
              {displayCtaText} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .instructor-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
        }
        @media (max-width: 640px) {
          .instructor-section-wrap {
            padding: 3.5rem 1rem !important;
          }
          .instructor-stat-box {
            padding: 0.75rem 0.35rem !important;
          }
          .instructor-stat-box p:first-child {
            font-size: 1.1rem !important;
          }
        }
        @media (max-width: 480px) {
          .instructor-cta-btn {
            width: 100% !important;
            justify-content: center !important;
            align-self: stretch !important;
          }
        }
      `}</style>
    </section>
  );
}
