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
  Plus,
  Trash2,
  X,
} from "lucide-react";

export interface ReferralCodeRow {
  id: string;
  code: string;
  owner_email: string;
  owner_name: string;
  owner_phone?: string;
  referrals_count: number;
  commission_paid_count: number;
  discount_inr?: number | null;
  commission_inr?: number | null;
  max_uses?: number | null;
  offer_note?: string;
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
  offer_note?: string;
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [codeType, setCodeType] = useState<"referral" | "coupon">("referral");
  const [newCodeForm, setNewCodeForm] = useState({
    code: "",
    owner_name: "",
    owner_email: "",
    owner_phone: "",
    discount_inr: "",
    commission_inr: "",
    max_uses: "",
    offer_note: "",
  });

  const usageCountByCode = useMemo(() => {
    const counts = new Map<string, number>();
    initialUsages.forEach((u) => {
      counts.set(u.referral_code, (counts.get(u.referral_code) || 0) + 1);
    });
    return counts;
  }, [initialUsages]);

  const codeLookup = useMemo(() => {
    const map = new Map<string, ReferralCodeRow>();
    codes.forEach((c) => map.set(c.code, c));
    return map;
  }, [codes]);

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

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    try {
      const res = await fetch("/api/admin/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newCodeForm, codeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create referral code");

      setCodes((prev) => [data.code, ...prev]);
      setNewCodeForm({
        code: "",
        owner_name: "",
        owner_email: "",
        owner_phone: "",
        discount_inr: "",
        commission_inr: "",
        max_uses: "",
        offer_note: "",
      });
      setShowCreateForm(false);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : "Failed to create referral code");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCode = async (row: ReferralCodeRow) => {
    if (
      !confirm(
        `Delete referral code "${row.code}"? It will no longer work at checkout, while past referral records remain preserved.`
      )
    ) {
      return;
    }
    setDeletingId(row.id);
    try {
      const res = await fetch(`/api/admin/leaderboard?id=${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete referral code");

      setCodes((prev) => prev.filter((c) => c.id !== row.id));
      if (selectedCodeFilter === row.code) {
        setSelectedCodeFilter("ALL");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete referral code");
    } finally {
      setDeletingId(null);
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

        {activeTab === "codes" && (
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((prev) => !prev);
              setCreateError("");
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              background: showCreateForm ? "var(--bg-surface-muted)" : "#1e6fff",
              color: showCreateForm ? "var(--text-primary)" : "#ffffff",
              border: showCreateForm ? "1px solid var(--border-default)" : "none",
              borderRadius: 10,
              padding: "0.725rem 1rem",
              fontSize: "0.875rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {showCreateForm ? <X size={16} /> : <Plus size={16} />}
            {showCreateForm ? "Close Form" : "Create Referral Code"}
          </button>
        )}
      </div>

      {/* Create Referral Code Panel */}
      {activeTab === "codes" && showCreateForm && (
        <form
          onSubmit={handleCreateCode}
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--accent-blue-border)",
            borderRadius: 16,
            padding: "1.5rem",
            marginBottom: "1.5rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            <div>
              <h3 style={{ fontSize: "1rem", fontWeight: 800, margin: "0 0 0.25rem", color: "var(--text-primary)" }}>
                {codeType === "coupon" ? "Create New Coupon Code" : "Create New Referral Code"}
              </h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", margin: 0 }}>
                {codeType === "coupon"
                  ? "Discount-only coupon code (no referrer commission). Custom offer & benefits appear only in Admin → Full Leaderboard & Referral Details."
                  : "Stored directly in the referral system and immediately valid at checkout. Custom offer & benefits appear only in Admin → Full Leaderboard & Referral Details."}
              </p>
            </div>

            {/* Toggle Switch: Referral Code vs Coupon Code */}
            <div
              role="group"
              aria-label="Code type toggle"
              style={{
                display: "inline-flex",
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-default)",
                borderRadius: 10,
                padding: 3,
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setCodeType("referral");
                  setCreateError("");
                }}
                style={{
                  padding: "0.45rem 0.875rem",
                  borderRadius: 8,
                  border: "none",
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  background: codeType === "referral" ? "#1e6fff" : "transparent",
                  color: codeType === "referral" ? "#ffffff" : "var(--text-secondary)",
                }}
              >
                Referral Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setCodeType("coupon");
                  setCreateError("");
                }}
                style={{
                  padding: "0.45rem 0.875rem",
                  borderRadius: 8,
                  border: "none",
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  background: codeType === "coupon" ? "#1e6fff" : "transparent",
                  color: codeType === "coupon" ? "#ffffff" : "var(--text-secondary)",
                }}
              >
                Coupon Code
              </button>
            </div>
          </div>

          {codeType === "coupon" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.875rem", marginBottom: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  value={newCodeForm.code}
                  onChange={(e) =>
                    setNewCodeForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                    }))
                  }
                  placeholder="e.g. SAVE20 or FESTIVE50"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.65rem 0.875rem",
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                  Discount Amount (₹ Off, 0 or more) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newCodeForm.discount_inr}
                  onChange={(e) => setNewCodeForm((prev) => ({ ...prev, discount_inr: e.target.value }))}
                  placeholder="e.g. 0, 20, 50"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.65rem 0.875rem",
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                  Max Uses (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={newCodeForm.max_uses}
                  onChange={(e) => setNewCodeForm((prev) => ({ ...prev, max_uses: e.target.value }))}
                  placeholder="Blank = Unlimited"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.65rem 0.875rem",
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                  }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                  Offer &amp; Referrer Benefits Note (Admin Only — Optional)
                </label>
                <input
                  type="text"
                  value={newCodeForm.offer_note}
                  onChange={(e) => setNewCodeForm((prev) => ({ ...prev, offer_note: e.target.value }))}
                  placeholder="e.g. ₹50 off promo campaign for webinar attendees"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.65rem 0.875rem",
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                  }}
                />
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.875rem", marginBottom: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Referral Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCodeForm.code}
                    onChange={(e) =>
                      setNewCodeForm((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                      }))
                    }
                    placeholder="e.g. CAMPUS10 or KIS-LAUNCH10"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Owner Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCodeForm.owner_name}
                    onChange={(e) => setNewCodeForm((prev) => ({ ...prev, owner_name: e.target.value }))}
                    placeholder="e.g. Rahul Sharma"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Owner Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newCodeForm.owner_email}
                    onChange={(e) => setNewCodeForm((prev) => ({ ...prev, owner_email: e.target.value }))}
                    placeholder="e.g. rahul@gmail.com"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Owner Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={newCodeForm.owner_phone}
                    onChange={(e) => setNewCodeForm((prev) => ({ ...prev, owner_phone: e.target.value }))}
                    placeholder="e.g. 9876543210"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Custom Discount (₹ Off, Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newCodeForm.discount_inr}
                    onChange={(e) => setNewCodeForm((prev) => ({ ...prev, discount_inr: e.target.value }))}
                    placeholder="Blank = 10% off"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Referrer Commission (₹, Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newCodeForm.commission_inr}
                    onChange={(e) => setNewCodeForm((prev) => ({ ...prev, commission_inr: e.target.value }))}
                    placeholder="Blank = ₹20"
                    style={{
                      width: "100%",
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.65rem 0.875rem",
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                  Offer &amp; Referrer Benefits Note (Admin Only — Optional)
                </label>
                <input
                  type="text"
                  value={newCodeForm.offer_note}
                  onChange={(e) => setNewCodeForm((prev) => ({ ...prev, offer_note: e.target.value }))}
                  placeholder="e.g. ₹25 off for student + ₹30 commission + campus ambassador perk"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.65rem 0.875rem",
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                  }}
                />
              </div>
            </>
          )}

          {createError && (
            <p style={{ margin: "0 0 0.75rem", fontSize: "0.8125rem", color: "#ef4444", fontWeight: 600 }}>
              {createError}
            </p>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.625rem" }}>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              style={{
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-default)",
                color: "var(--text-secondary)",
                borderRadius: 8,
                padding: "0.6rem 1rem",
                fontSize: "0.8125rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              style={{
                background: "#1e6fff",
                border: "none",
                color: "#ffffff",
                borderRadius: 8,
                padding: "0.6rem 1.25rem",
                fontSize: "0.8125rem",
                fontWeight: 700,
                cursor: creating ? "not-allowed" : "pointer",
              }}
            >
              {creating ? "Creating..." : "Create & Activate Code"}
            </button>
          </div>
        </form>
      )}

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
                <th>Commission</th>
                <th>Actions</th>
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
                  const isPlatformCoupon = c.owner_email.endsWith("@procareerlabs.internal");
                  const usedCount = usageCountByCode.get(c.code) || 0;
                  const isExpired =
                    c.max_uses !== null &&
                    c.max_uses !== undefined &&
                    usedCount >= Number(c.max_uses);
                  const perRefComm = c.commission_inr ?? 20;
                  const totalEarned = c.referrals_count * perRefComm;
                  const pendingCount = Math.max(0, c.referrals_count - (c.commission_paid_count || 0));
                  const pendingAmount = pendingCount * perRefComm;

                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700, color: "var(--text-primary)" }}>#{idx + 1}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                          <code
                            style={{
                              background: isPlatformCoupon ? "var(--accent-gold-soft)" : "var(--accent-blue-soft)",
                              border: isPlatformCoupon ? "1px solid var(--accent-gold-border)" : "1px solid var(--accent-blue-border)",
                              color: isPlatformCoupon ? "var(--accent-gold)" : "var(--accent-blue-text)",
                              padding: "0.25rem 0.6rem",
                              borderRadius: 6,
                              fontWeight: 800,
                              fontSize: "0.8125rem",
                            }}
                          >
                            {c.code}
                          </code>
                          {isPlatformCoupon && (
                            <span
                              style={{
                                fontSize: "0.65rem",
                                fontWeight: 800,
                                padding: "0.15rem 0.45rem",
                                borderRadius: 9999,
                                background: "var(--accent-gold-soft)",
                                color: "var(--accent-gold)",
                                border: "1px solid var(--accent-gold-border)",
                              }}
                            >
                              COUPON · ₹{c.discount_inr ?? 0} OFF
                            </span>
                          )}
                          {c.max_uses !== null && c.max_uses !== undefined && (
                            <span
                              style={{
                                fontSize: "0.65rem",
                                fontWeight: 800,
                                padding: "0.15rem 0.45rem",
                                borderRadius: 9999,
                                background: isExpired ? "rgba(239, 68, 68, 0.14)" : "var(--bg-surface-muted)",
                                color: isExpired ? "#ef4444" : "var(--text-secondary)",
                                border: isExpired ? "1px solid rgba(239, 68, 68, 0.35)" : "1px solid var(--border-default)",
                              }}
                            >
                              {isExpired ? `EXPIRED (${usedCount}/${c.max_uses})` : `${usedCount}/${c.max_uses} uses`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{c.owner_name}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                          {isPlatformCoupon ? (
                            <span>Admin Promo Coupon</span>
                          ) : (
                            <>
                              <Mail size={12} /> {c.owner_email}
                            </>
                          )}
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
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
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

                          <button
                            type="button"
                            onClick={() => handleDeleteCode(c)}
                            disabled={deletingId === c.id}
                            title={`Delete ${c.code}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              background: "rgba(239, 68, 68, 0.12)",
                              color: "#ef4444",
                              border: "1px solid rgba(239, 68, 68, 0.3)",
                              borderRadius: 8,
                              padding: "0.35rem 0.6rem",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              cursor: deletingId === c.id ? "not-allowed" : "pointer",
                            }}
                          >
                            <Trash2 size={13} />
                            {deletingId === c.id ? "..." : "Delete"}
                          </button>
                        </div>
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
                <th>Offer &amp; Benefits</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsages.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                    No referral enrollments match your search or filter yet.
                  </td>
                </tr>
              ) : (
                filteredUsages.map((u, idx) => {
                  const codeMeta = codeLookup.get(u.referral_code);
                  const discountGiven = Math.max(0, Number(u.original_price) - Number(u.discounted_price));
                  const noteText = u.offer_note || codeMeta?.offer_note || "";

                  return (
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
                      <td style={{ fontSize: "0.75rem", color: "var(--text-secondary)", maxWidth: 240 }}>
                        <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                          ₹{discountGiven} off{u.commission_inr > 0 ? ` · ₹${u.commission_inr} comm` : ""}
                        </div>
                        {noteText ? (
                          <div style={{ color: "var(--text-muted)", marginTop: 2 }}>{noteText}</div>
                        ) : null}
                      </td>
                      <td style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                        {new Date(u.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
