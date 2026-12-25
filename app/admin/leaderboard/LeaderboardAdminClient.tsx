"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Trophy,
  Ticket,
  CheckCircle2,
  Mail,
  Phone,
  Filter,
} from "lucide-react";

export interface ReferralCodeRow {
  id: string;
  code: string;
  owner_email: string;
  owner_name: string;
  owner_phone?: string;
  referrals_count: number;
  commission_paid_count: number;
  created_at: string;
}

export interface ReferralUsageRow {
  id: string;
  referral_code: string;
  referrer_email?: string | null;
  buyer_email: string;
  buyer_name: string;
  buyer_phone?: string;
  course_id: string;
  course_title?: string;
  original_price: number;
  discounted_price: number;
  commission_inr: number;
  payment_id?: string;
  created_at: string;
}

interface LeaderboardAdminClientProps {
  initialCodes: ReferralCodeRow[];
  initialUsages: ReferralUsageRow[];
}

export default function LeaderboardAdminClient({
  initialCodes,
  initialUsages,
}: LeaderboardAdminClientProps) {
  const [activeTab, setActiveTab] = useState<"codes" | "leaderboard">("codes");
  const [codes, setCodes] = useState<ReferralCodeRow[]>(initialCodes);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCodeFilter, setSelectedCodeFilter] = useState("ALL");
  const [payingId, setPayingId] = useState<string | null>(null);

  const uniqueCodes = useMemo(() => {
    const set = new Set<string>(["LAUNCH10"]);
    codes.forEach((c) => set.add(c.code));
    initialUsages.forEach((u) => set.add(u.referral_code));
    return Array.from(set);
  }, [codes, initialUsages]);

  const filteredCodes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return codes.filter((c) => {
      const matchesCode = selectedCodeFilter === "ALL" || c.code === selectedCodeFilter;
      if (!matchesCode) return false;
      if (!term) return true;
      return (
        c.code.toLowerCase().includes(term) ||
        c.owner_name.toLowerCase().includes(term) ||
        c.owner_email.toLowerCase().includes(term) ||
        (c.owner_phone || "").toLowerCase().includes(term)
      );
    });
  }, [codes, searchTerm, selectedCodeFilter]);

  const filteredUsages = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return initialUsages.filter((u) => {
      const matchesCode =
        selectedCodeFilter === "ALL" || u.referral_code === selectedCodeFilter;
      if (!matchesCode) return false;
      if (!term) return true;
      return (
        u.referral_code.toLowerCase().includes(term) ||
        u.buyer_name.toLowerCase().includes(term) ||
        u.buyer_email.toLowerCase().includes(term) ||
        (u.buyer_phone || "").toLowerCase().includes(term) ||
        (u.referrer_email || "").toLowerCase().includes(term)
      );
    });
  }, [initialUsages, searchTerm, selectedCodeFilter]);

  const handleMarkPaid = async (id: string) => {
    setPayingId(id);
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      setCodes((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, commission_paid_count: data.commission_paid_count }
            : c
        )
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to mark paid");
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div>
      {/* Top 2-Section Toggle */}
      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 14,
          padding: "0.5rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("codes")}
          style={{
            flex: "1 1 220px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0.875rem 1rem",
            borderRadius: 10,
            border:
              activeTab === "codes"
                ? "1px solid var(--accent-blue-border)"
                : "1px solid transparent",
            background:
              activeTab === "codes" ? "var(--accent-blue-soft)" : "transparent",
            color:
              activeTab === "codes"
                ? "var(--accent-blue-text)"
                : "var(--text-secondary)",
            fontWeight: activeTab === "codes" ? 700 : 500,
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          <Ticket size={17} />
          Generated Referral Codes ({codes.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("leaderboard")}
          style={{
            flex: "1 1 220px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0.875rem 1rem",
            borderRadius: 10,
            border:
              activeTab === "leaderboard"
                ? "1px solid var(--accent-gold-border)"
                : "1px solid transparent",
            background:
              activeTab === "leaderboard"
                ? "var(--accent-gold-soft)"
                : "transparent",
            color:
              activeTab === "leaderboard"
                ? "var(--accent-gold)"
                : "var(--text-secondary)",
            fontWeight: activeTab === "leaderboard" ? 700 : 500,
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          <Trophy size={17} />
          Full Leaderboard &amp; Referral Details ({initialUsages.length})
        </button>
      </div>

      {/* Search & Referral Code Filter */}
      <div
        style={{
          display: "flex",
          gap: "1rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 460 }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
            }}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Name, Gmail, Phone, or Referral Code..."
            style={{
              width: "100%",
              background: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: 10,
              padding: "0.75rem 1rem 0.75rem 2.5rem",
              color: "var(--text-primary)",
              fontSize: "0.875rem",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Filter size={16} color="var(--text-muted)" />
          <select
            value={selectedCodeFilter}
            onChange={(e) => setSelectedCodeFilter(e.target.value)}
            aria-label="Filter by referral code"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: 10,
              padding: "0.725rem 1rem",
              color: "var(--text-primary)",
              fontSize: "0.875rem",
              fontWeight: 600,
            }}
          >
            <option value="ALL">All Referral Codes</option>
            {uniqueCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 1: Generated Referral Codes & Commissions */}
      {activeTab === "codes" && (
        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 18,
            overflowX: "auto",
          }}
        >
          <table className="data-table">
            <thead>
              <tr style={{ background: "var(--bg-surface-subtle)" }}>
                <th>Sl.No</th>
                <th>Referral Code</th>
                <th>Owner Name &amp; Gmail</th>
                <th>Phone</th>
                <th>Referrals</th>
                <th>Commission (₹20 × Ref)</th>
                <th>Payout Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredCodes.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                    No generated referral codes match your filter yet.
                  </td>
                </tr>
              ) : (
                filteredCodes.map((c, idx) => {
                  const totalEarned = c.referrals_count * 20;
                  const pendingCount = Math.max(0, c.referrals_count - (c.commission_paid_count || 0));
                  const pendingAmount = pendingCount * 20;

                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700, color: "var(--text-primary)" }}>#{idx + 1}</td>
                      <td>
                        <code
                          style={{
                            background: "var(--accent-blue-soft)",
                            border: "1px solid var(--accent-blue-border)",
                            color: "var(--accent-blue-text)",
                            padding: "0.25rem 0.6rem",
                            borderRadius: 6,
                            fontWeight: 800,
                            fontSize: "0.8125rem",
                          }}
                        >
                          {c.code}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{c.owner_name}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                          <Mail size={12} /> {c.owner_email}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                          <Phone size={12} /> {c.owner_phone || "—"}
                        </div>
                      </td>
                      <td style={{ fontWeight: 800, color: "var(--text-primary)" }}>{c.referrals_count}</td>
                      <td>
                        <div style={{ fontWeight: 800, color: "#10b981" }}>₹{totalEarned}</div>
                        {pendingAmount > 0 && (
                          <div style={{ fontSize: "0.75rem", color: "var(--accent-gold)" }}>
                            ₹{pendingAmount} pending
                          </div>
                        )}
                      </td>
                      <td>
                        {pendingAmount > 0 ? (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(c.id)}
                            disabled={payingId === c.id}
                            style={{
                              background: "#10b981",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: 8,
                              padding: "0.4rem 0.75rem",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              cursor: payingId === c.id ? "not-allowed" : "pointer",
                            }}
                          >
                            {payingId === c.id ? "Updating..." : "Mark Paid"}
                          </button>
                        ) : (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            <CheckCircle2 size={14} color="#10b981" /> Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Section 2: Full Leaderboard & Referral Details */}
      {activeTab === "leaderboard" && (
        <div
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 18,
            overflowX: "auto",
          }}
        >
          <table className="data-table">
            <thead>
              <tr style={{ background: "var(--bg-surface-subtle)" }}>
                <th>Sl.No</th>
                <th>Student Name &amp; Gmail</th>
                <th>Phone</th>
                <th>Referral Code Used</th>
                <th>Workshop</th>
                <th>Paid Amount</th>
                <th>Referrer Commission</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsages.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                    No referral enrollments match your search or filter yet.
                  </td>
                </tr>
              ) : (
                filteredUsages.map((u, idx) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700, color: "var(--text-primary)" }}>#{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{u.buyer_name}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Mail size={12} /> {u.buyer_email}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                        <Phone size={12} /> {u.buyer_phone || "—"}
                      </div>
                    </td>
                    <td>
                      <code
                        style={{
                          background: "var(--accent-gold-soft)",
                          border: "1px solid var(--accent-gold-border)",
                          color: "var(--accent-gold)",
                          padding: "0.2rem 0.5rem",
                          borderRadius: 6,
                          fontWeight: 800,
                          fontSize: "0.75rem",
                        }}
                      >
                        {u.referral_code}
                      </code>
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                      {u.course_title || "AI Workshop"}
                    </td>
                    <td style={{ fontWeight: 800, color: "#10b981" }}>
                      ₹{u.discounted_price}{" "}
                      <span style={{ textDecoration: "line-through", color: "var(--text-muted)", fontWeight: 500, fontSize: "0.75rem" }}>
                        ₹{u.original_price}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: u.commission_inr > 0 ? "var(--accent-blue-text)" : "var(--text-muted)" }}>
                      {u.commission_inr > 0 ? `₹${u.commission_inr}` : "—"}
                    </td>
                    <td style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {new Date(u.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
