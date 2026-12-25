"use client";

import { Mail, MessageSquare, RotateCcw, Sparkles, Image as ImageIcon } from "lucide-react";
import { formatGoogleDriveUrl } from "@/lib/utils";

export const DEFAULT_EMAIL_SUBJECT =
  "Welcome to {{workshop}}, {{name}}! Your WhatsApp Access";

export const DEFAULT_EMAIL_BODY = `Hi {{name}},

Thank you for enrolling in {{workshop}} (₹{{amount}})!

Your Student ID: {{student_id}}

Join our private WhatsApp community for live session links, updates, and bonus materials:
{{whatsapp_link}}

See you in the live session!
Team ProCareerLabs`;

interface EmailDraftTabProps {
  whatsappLink: string;
  setWhatsappLink: (val: string) => void;
  gifUrl: string;
  setGifUrl: (val: string) => void;
  emailSubject: string;
  setEmailSubject: (val: string) => void;
  emailBody: string;
  setEmailBody: (val: string) => void;
}

export default function EmailDraftTab({
  whatsappLink,
  setWhatsappLink,
  gifUrl,
  setGifUrl,
  emailSubject,
  setEmailSubject,
  emailBody,
  setEmailBody,
}: EmailDraftTabProps) {
  const previewGifSrc = gifUrl.trim() ? formatGoogleDriveUrl(gifUrl.trim()) : "";

  const applyPlaceholders = (text: string) =>
    text
      .replace(/\{\{name\}\}/g, "Rahul Sharma")
      .replace(/\{\{workshop\}\}/g, "AI Masterclass")
      .replace(/\{\{amount\}\}/g, "99")
      .replace(/\{\{student_id\}\}/g, "PCL-2026-12345")
      .replace(/\{\{referral_code\}\}/g, "RAH-LAUNCH10")
      .replace(
        /\{\{whatsapp_link\}\}/g,
        whatsappLink.trim() || "https://chat.whatsapp.com/your-group-link"
      );

  const renderPreviewBody = () => {
    const filled = applyPlaceholders(emailBody || DEFAULT_EMAIL_BODY);
    if (!previewGifSrc) {
      return filled.replace(/\{\{gif\}\}/g, "");
    }
    const parts = filled.includes("{{gif}}")
      ? filled.split("{{gif}}")
      : ["", "\n" + filled];

    return parts.map((part, idx) => (
      <span key={idx}>
        {part}
        {idx < parts.length - 1 && (
          <span style={{ display: "block", margin: "0.75rem 0" }}>
            <img
              src={previewGifSrc}
              alt="Email GIF preview"
              style={{
                maxWidth: "100%",
                maxHeight: 220,
                borderRadius: 10,
                border: "1px solid var(--border-subtle)",
                objectFit: "contain",
              }}
            />
          </span>
        )}
      </span>
    ));
  };

  const handleReset = () => {
    setEmailSubject(DEFAULT_EMAIL_SUBJECT);
    setEmailBody(DEFAULT_EMAIL_BODY);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 16,
          padding: "1.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1.125rem",
                fontWeight: 800,
                margin: "0 0 0.25rem",
                color: "var(--text-primary)",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <Mail size={18} color="#10b981" /> Automated Enrollment Email &amp; WhatsApp Link
            </h2>
            <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)" }}>
              Sent automatically to the student&apos;s signed-in email right after payment succeeds.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.5rem 0.875rem",
              borderRadius: 10,
              border: "1px solid var(--border-default)",
              background: "var(--bg-surface-subtle)",
              color: "var(--text-secondary)",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={14} /> Reset Default Draft
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}
            >
              <MessageSquare size={15} color="#10b981" /> WhatsApp Group / Community Link
            </label>
            <input
              type="url"
              value={whatsappLink}
              onChange={(e) => setWhatsappLink(e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className="input-field"
            />
          </div>

          <div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}
            >
              <ImageIcon size={15} color="#1e6fff" /> Inline Email GIF Link (Google Drive or Direct .gif URL)
            </label>
            <input
              type="url"
              value={gifUrl}
              onChange={(e) => setGifUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/.../view"
              className="input-field"
            />
            <p style={{ margin: "0.375rem 0 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Share the Google Drive GIF as &ldquo;Anyone with the link&rdquo;, then place <code>{"{{gif}}"}</code> anywhere in the email body below.
            </p>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}
            >
              Email Subject
            </label>
            <input
              type="text"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              placeholder={DEFAULT_EMAIL_SUBJECT}
              className="input-field"
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}
            >
              Email Body Context
            </label>
            <textarea
              rows={9}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="input-field"
              style={{ fontFamily: "inherit", lineHeight: 1.6, resize: "vertical" }}
            />
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "0.5rem",
                marginTop: "0.625rem",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                Supported placeholders:
              </span>
              {["{{name}}", "{{workshop}}", "{{amount}}", "{{student_id}}", "{{referral_code}}", "{{whatsapp_link}}", "{{gif}}"].map(
                (tag) => (
                  <code
                    key={tag}
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.2rem 0.5rem",
                      borderRadius: 6,
                      background: "var(--accent-blue-soft)",
                      color: "var(--accent-blue-text)",
                      border: "1px solid var(--accent-blue-border)",
                    }}
                  >
                    {tag}
                  </code>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Preview */}
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 16,
          padding: "1.5rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.8125rem",
            fontWeight: 700,
            color: "var(--accent-blue-text)",
            marginBottom: "0.75rem",
          }}
        >
          <Sparkles size={15} /> Sample Email Preview
        </div>
        <div
          style={{
            background: "var(--bg-surface-subtle)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: "1.25rem",
          }}
        >
          <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.75rem" }}>
            Subject: {applyPlaceholders(emailSubject || DEFAULT_EMAIL_SUBJECT)}
          </div>
          <div
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              fontFamily: "inherit",
              fontSize: "0.875rem",
              lineHeight: 1.65,
              color: "var(--text-secondary)",
            }}
          >
            {renderPreviewBody()}
          </div>
        </div>
      </div>
    </div>
  );
}
