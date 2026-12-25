"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Globe, Share2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface FooterWorkshop {
  title: string;
  slug: string;
}

interface FooterProps {
  workshops?: FooterWorkshop[];
}

export default function Footer({ workshops: initialWorkshops }: FooterProps = {}) {
  const year = new Date().getFullYear();
  const [workshops, setWorkshops] = useState<FooterWorkshop[]>(initialWorkshops ?? []);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase
      .from("courses")
      .select("title, slug")
      .eq("status", "published")
      .order("order_index", { ascending: true })
      .then(({ data }) => {
        if (active && data) {
          setWorkshops(data);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const links = {
    Workshops: [
      { label: "All Workshops", href: "/workshops" },
      ...workshops.map((w) => ({
        label: w.title,
        href: `/workshops/${w.slug}`,
      })),
    ],
    Legal: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Refund Policy", href: "/refund-policy" },
      { label: "Contact Us", href: "/contact" },
    ],
  };

  return (
    <footer
      style={{
        background: "var(--bg-footer)",
        borderTop: "1px solid var(--border-subtle)",
        padding: "4rem 1.5rem 2rem",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Top row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1.2fr 1.2fr",
            gap: "3rem",
            marginBottom: "3rem",
          }}
          className="footer-grid"
        >
          {/* Brand */}
          <div>
            <Link
              href="/"
              aria-label="ProCareerLabs Home"
              style={{
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
                marginBottom: "1rem",
                cursor: "pointer",
              }}
            >
              <img
                src="/logo.jpeg"
                alt="ProCareerLabs Logo"
                width={56}
                height={56}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 12,
                  objectFit: "contain",
                  flexShrink: 0,
                }}
              />
            </Link>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "1.5rem", maxWidth: 280 }}>
              AI-powered education platform helping Indian professionals earn more, grow faster, and build careers that matter.
            </p>

            {/* Contact */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.5rem" }}>
              <a
                href="mailto:procareerlab@gmail.com"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-secondary)", fontSize: "0.875rem", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--accent-blue)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-secondary)")}
              >
                <Mail size={14} color="var(--accent-blue)" /> procareerlab@gmail.com
              </a>
              <Link
                href="/contact"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent-blue-text)", fontSize: "0.875rem", textDecoration: "none", fontWeight: 600, transition: "color 0.2s" }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--accent-blue)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--accent-blue-text)")}
              >
                💬 Open Support Form →
              </Link>
            </div>

            {/* Social */}
            <div style={{ display: "flex", gap: "0.75rem" }}>
              {[
                { label: "LinkedIn", icon: <Globe size={16} />, href: "https://www.linkedin.com" },
                {
                  label: "Instagram",
                  icon: (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  ),
                  href: "https://www.instagram.com/procareerlab/",
                },
                {
                  label: "Share",
                  icon: <Share2 size={16} />,
                  href: "#share",
                  onClick: (e: React.MouseEvent) => {
                    e.preventDefault();
                    if (typeof navigator !== "undefined" && navigator.share) {
                      navigator.share({
                        title: "ProCareerLabs | AI-Powered Learning",
                        text: "Transform your career with high-income AI & LinkedIn skills at ProCareerLabs!",
                        url: window.location.origin,
                      }).catch(() => {});
                    } else if (typeof window !== "undefined") {
                      navigator.clipboard?.writeText(window.location.origin);
                      alert("Link copied to clipboard!");
                    }
                  },
                },
              ].map((social, i) => (
                <a
                  key={i}
                  href={social.href}
                  onClick={social.onClick}
                  title={social.label}
                  target={social.href.startsWith("http") ? "_blank" : undefined}
                  rel={social.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  style={{
                    width: 36,
                    height: 36,
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 9,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--text-secondary)",
                    textDecoration: "none",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--accent-blue-border)";
                    (e.currentTarget as HTMLElement).style.color = "var(--accent-blue)";
                    (e.currentTarget as HTMLElement).style.background = "var(--accent-blue-soft)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--border-subtle)";
                    (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
                    (e.currentTarget as HTMLElement).style.background = "var(--bg-surface)";
                  }}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(links).map(([title, items]) => (
            <div key={title}>
              <h4
                style={{
                  color: "var(--text-primary)",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  marginBottom: "1rem",
                  letterSpacing: "0.03em",
                }}
              >
                {title}
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                {items.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    style={{
                      color: "var(--text-secondary)",
                      fontSize: "0.875rem",
                      textDecoration: "none",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) => ((e.target as HTMLElement).style.color = "var(--text-primary)")}
                    onMouseLeave={(e) => ((e.target as HTMLElement).style.color = "var(--text-secondary)")}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: "var(--border-subtle)", marginBottom: "1.5rem" }} />

        {/* Bottom row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem", margin: 0 }}>
            © {year} ProCareerLabs. All rights reserved.
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .footer-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 2rem !important;
          }
        }
        @media (max-width: 480px) {
          .footer-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </footer>
  );
}
