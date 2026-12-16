"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Who is this course for?",
    a: "This is for working professionals — salaried employees, freelancers, consultants, and business owners — who want to use AI to earn more or save time. No technical background needed.",
  },
  {
    q: "Do I need to know coding or AI tools beforehand?",
    a: "Absolutely not. Neeraj teaches from scratch, assuming zero prior knowledge. If you can use WhatsApp, you can learn what's taught here.",
  },
  {
    q: "Will I get a recording after the live session?",
    a: "Yes! Lifetime access to recordings and all course materials is included with every enrollment.",
  },
  {
    q: "Is there a money-back guarantee?",
    a: "Yes. We offer a 7-day refund policy, no questions asked. If you're not satisfied within 7 days of enrollment, just contact support and we'll process your refund.",
  },
  {
    q: "How do I join the live session?",
    a: "After enrollment, you'll receive a Zoom link via email and on your dashboard. Simply click to join on the scheduled date and time.",
  },
  {
    q: "Will I get a certificate?",
    a: "Yes! Upon completing the course (100% progress), you'll automatically receive a ProCareerLabs certificate of completion, shareable on LinkedIn.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept UPI, credit/debit cards, net banking, and EMI options — all processed securely through Razorpay.",
  },
  {
    q: "Can I access the course on mobile?",
    a: "Yes, the student portal is fully mobile-responsive. You can learn on your phone, tablet, or desktop.",
  },
];

export interface FAQItem {
  q: string;
  a: string;
}

export interface FAQSectionProps {
  badge?: string;
  title?: string;
  faqs?: FAQItem[];
}

export default function FAQSection({ badge, title, faqs }: FAQSectionProps = {}) {
  const [open, setOpen] = useState<number | null>(null);

  const displayBadge = badge || "FAQ";
  const displayTitle = title || "Questions, answered";
  const displayFaqs = faqs && faqs.length > 0 ? faqs : FAQS;

  return (
    <section
      id="faq"
      className="faq-section-wrap"
      style={{
        padding: "5rem 1.5rem",
        background: "var(--bg-page-alt)",
      }}
    >
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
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
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            {displayTitle}
          </h2>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            boxShadow: "var(--shadow-sm)",
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          {displayFaqs.map((faq, i) => (
            <div
              key={i}
              style={{
                borderBottom: i < displayFaqs.length - 1 ? "1px solid var(--border-subtle)" : "none",
              }}
            >
              <button
                className="faq-toggle-btn"
                onClick={() => setOpen(open === i ? null : i)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "1.375rem 1.75rem",
                  background: "none",
                  border: "none",
                  color: open === i ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: 600,
                  fontSize: "1rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  transition: "all 0.2s",
                }}
              >
                {faq.q}
                <div
                  style={{
                    flexShrink: 0,
                    color: open === i ? "var(--accent-blue)" : "var(--text-muted)",
                    transition: "transform 0.3s ease",
                    transform: open === i ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                >
                  <ChevronDown size={20} />
                </div>
              </button>

              <div
                style={{
                  maxHeight: open === i ? 400 : 0,
                  overflow: "hidden",
                  transition: "max-height 0.3s ease",
                }}
              >
                <p
                  className="faq-answer-text"
                  style={{
                    padding: "0 1.75rem 1.375rem",
                    color: "var(--text-secondary)",
                    fontSize: "0.9375rem",
                    lineHeight: 1.7,
                    margin: 0,
                  }}
                >
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 640px) {
          .faq-section-wrap {
            padding: 3.5rem 1rem !important;
          }
          .faq-toggle-btn {
            padding: 1.15rem 1rem !important;
            font-size: 0.9375rem !important;
          }
          .faq-answer-text {
            padding: 0 1rem 1.15rem !important;
            font-size: 0.875rem !important;
          }
        }
      `}</style>
    </section>
  );
}
