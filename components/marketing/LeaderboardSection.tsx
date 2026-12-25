"use client";

import { Trophy, Award } from "lucide-react";

export interface LeaderboardEntry {
  slNo: number;
  name: string;
  referrals: number;
}

interface LeaderboardSectionProps {
  entries?: LeaderboardEntry[];
}

export default function LeaderboardSection({ entries = [] }: LeaderboardSectionProps) {
  return (
    <section
      id="leaderboard"
      style={{
        padding: "5rem 1.5rem",
        background: "var(--bg-page)",
        position: "relative",
      }}
    >
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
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
            <Trophy size={14} /> Referral Leaderboard (Top 15)
          </span>
          <h2
            style={{
              fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)",
              fontWeight: 800,
              color: "var(--text-primary)",
              margin: "0 0 0.75rem",
              letterSpacing: "-0.02em",
            }}
          >
            Top Community Referrers
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: 0 }}>
            Share your referral code after enrolling — your friends get <strong>10% off</strong> and you earn <strong>₹20 per referral</strong>!
          </p>
        </div>

        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 20,
            boxShadow: "var(--shadow-md)",
            overflow: "hidden",
          }}
        >
          {entries.length === 0 ? (
            <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-secondary)" }}>
              <Award size={36} color="var(--accent-gold)" style={{ margin: "0 auto 0.75rem" }} />
              <p style={{ margin: "0 0 0.35rem", fontWeight: 700, color: "var(--text-primary)" }}>
                Be the first on the Leaderboard!
              </p>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-muted)" }}>
                Enroll in any workshop with <code>LAUNCH10</code> to unlock your personal referral code and start earning ₹20 per referral.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="data-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--bg-surface-subtle)" }}>
                    <th style={{ width: 90, padding: "1rem 1.25rem" }}>Sl.No</th>
                    <th style={{ padding: "1rem 1.25rem" }}>Name</th>
                    <th style={{ width: 200, textAlign: "right", padding: "1rem 1.25rem" }}>
                      Number of Referrals
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={`${entry.slNo}-${entry.name}`}>
                      <td style={{ padding: "0.95rem 1.25rem", fontWeight: 800, color: entry.slNo <= 3 ? "var(--accent-gold)" : "var(--text-primary)" }}>
                        #{entry.slNo}
                      </td>
                      <td style={{ padding: "0.95rem 1.25rem", fontWeight: 700, color: "var(--text-primary)" }}>
                        {entry.name}
                      </td>
                      <td style={{ padding: "0.95rem 1.25rem", textAlign: "right" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: 44,
                            padding: "0.25rem 0.75rem",
                            borderRadius: 9999,
                            background: "var(--accent-blue-soft)",
                            border: "1px solid var(--accent-blue-border)",
                            color: "var(--accent-blue-text)",
                            fontWeight: 800,
                            fontSize: "0.875rem",
                          }}
                        >
                          {entry.referrals}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
