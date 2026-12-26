"use client";
import { useState } from "react";
import { Search, Phone, MapPin, Mail, Copy, Check, Download } from "lucide-react";

interface StudentTransaction {
  id: string;
  student_id_code?: string;
  student_name?: string;
  student_email?: string;
  student_phone?: string;
  student_address?: string;
  amount_inr?: number;
  status?: string;
  razorpay_utr_id?: string;
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  applied_code?: string;
  created_at?: string;
  courses?: { title?: string } | null;
}

interface StudentTableClientProps {
  initialTransactions: StudentTransaction[];
  initialProfiles?: Record<string, unknown>[];
}

export default function StudentTableClient({
  initialTransactions,
}: StudentTableClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUtr(text);
    setTimeout(() => setCopiedUtr(null), 2000);
  };

  const handleExportCsv = () => {
    const headers = [
      "Student ID",
      "Full Name",
      "Email",
      "Phone",
      "City / Address",
      "Workshop",
      "Amount Paid (INR)",
      "Coupon / Referral Code",
      "Status",
      "Razorpay Order ID",
      "Razorpay Payment / UTR ID",
      "Date",
    ];
    const escapeCell = (val: unknown) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredTransactions.map((tx) => [
      tx.student_id_code || "PCL-MEMBER",
      tx.student_name || "Learner",
      tx.student_email || "",
      tx.student_phone || "",
      tx.student_address || "",
      tx.courses?.title || "AI Masterclass",
      tx.amount_inr ?? 0,
      tx.applied_code || "",
      tx.status || "success",
      tx.razorpay_order_id || "",
      tx.razorpay_utr_id || tx.razorpay_payment_id || "",
      tx.created_at ? new Date(tx.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "",
    ]);
    const csv =
      "\uFEFF" +
      [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `procareerlabs-students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTransactions = initialTransactions.filter((tx) => {
    const term = searchTerm.toLowerCase();
    return (
      tx.student_name?.toLowerCase().includes(term) ||
      tx.student_email?.toLowerCase().includes(term) ||
      tx.student_phone?.toLowerCase().includes(term) ||
      tx.student_id_code?.toLowerCase().includes(term) ||
      tx.razorpay_utr_id?.toLowerCase().includes(term) ||
      tx.razorpay_order_id?.toLowerCase().includes(term) ||
      tx.student_address?.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      {/* Search Bar & Export */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", minWidth: 320, flex: 1, maxWidth: 480 }}>
          <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search by Student ID, Name, Email, Phone, or UTR number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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

        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <span style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
            Showing <strong>{filteredTransactions.length}</strong> records
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "var(--accent-blue)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "0.875rem",
              padding: "0.625rem 1rem",
              borderRadius: 10,
              border: "none",
              cursor: filteredTransactions.length === 0 ? "not-allowed" : "pointer",
              opacity: filteredTransactions.length === 0 ? 0.55 : 1,
            }}
          >
            <Download size={16} />
            Export Excel (.csv)
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 18,
          overflowX: "auto",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "var(--bg-surface-subtle)", borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
              <th style={{ padding: "1rem 1.25rem" }}>Student ID</th>
              <th style={{ padding: "1rem 1.25rem" }}>Name & Email</th>
              <th style={{ padding: "1rem 1.25rem" }}>Phone & Address</th>
              <th style={{ padding: "1rem 1.25rem" }}>Enrolled Course</th>
              <th style={{ padding: "1rem 1.25rem" }}>Bank UTR / Ref ID</th>
              <th style={{ padding: "1rem 1.25rem" }}>Amount</th>
              <th style={{ padding: "1rem 1.25rem" }}>Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                  No students or transactions match your search query.
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => (
                <tr key={tx.id} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)" }}>
                  {/* Student ID */}
                  <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                    <span
                      style={{
                        background: "rgba(245, 166, 35, 0.15)",
                        border: "1px solid rgba(245, 166, 35, 0.3)",
                        color: "#f5a623",
                        fontFamily: "monospace",
                        fontWeight: 800,
                        fontSize: "0.8125rem",
                        padding: "0.25rem 0.5rem",
                        borderRadius: 6,
                      }}
                    >
                      {tx.student_id_code || "PCL-MEMBER"}
                    </span>
                  </td>

                  {/* Name & Email */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                      {tx.student_name || "Learner"}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Mail size={12} /> {tx.student_email}
                    </div>
                  </td>

                  {/* Phone & Address */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <div style={{ color: "#60a5fa", fontSize: "0.8125rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Phone size={12} /> {tx.student_phone || "Not provided"}
                    </div>
                    {tx.student_address && (
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", maxWidth: 200, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: "0.25rem", marginTop: 2 }}>
                        <MapPin size={12} /> {tx.student_address}
                      </div>
                    )}
                  </td>

                  {/* Course */}
                  <td style={{ padding: "1rem 1.25rem", color: "var(--text-secondary)", fontSize: "0.8125rem" }}>
                    {tx.courses?.title || "AI Masterclass"}
                  </td>

                  {/* UTR ID */}
                  <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: "0.8125rem",
                          color: "#10b981",
                          background: "rgba(16, 185, 129, 0.1)",
                          padding: "0.2rem 0.4rem",
                          borderRadius: 4,
                        }}
                      >
                        {tx.razorpay_utr_id || tx.razorpay_payment_id || "UTR-VERIFIED"}
                      </span>
                      <button
                        onClick={() => handleCopy(tx.razorpay_utr_id || tx.razorpay_payment_id || "")}
                        title="Copy UTR ID"
                        style={{
                          background: "none",
                          border: "none",
                          color: copiedUtr === (tx.razorpay_utr_id || tx.razorpay_payment_id) ? "#10b981" : "var(--text-muted)",
                          cursor: "pointer",
                          padding: 2,
                        }}
                      >
                        {copiedUtr === (tx.razorpay_utr_id || tx.razorpay_payment_id) ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                    <div style={{ fontSize: "0.6875rem", color: "#475569", fontFamily: "monospace", marginTop: 2 }}>
                      {tx.razorpay_order_id}
                    </div>
                  </td>

                  {/* Amount */}
                  <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                    <div style={{ fontWeight: 800, color: "#10b981" }}>₹{tx.amount_inr}</div>
                    {tx.applied_code ? (
                      <div style={{ marginTop: 4 }}>
                        <code
                          style={{
                            fontSize: "0.6875rem",
                            fontWeight: 800,
                            padding: "0.15rem 0.45rem",
                            borderRadius: 6,
                            background: "var(--accent-blue-soft)",
                            border: "1px solid var(--accent-blue-border)",
                            color: "var(--accent-blue-text)",
                          }}
                        >
                          {tx.applied_code}
                        </code>
                      </div>
                    ) : null}
                  </td>

                  {/* Date */}
                  <td style={{ padding: "1rem 1.25rem", color: "var(--text-muted)", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                    {tx.created_at
                      ? new Date(tx.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
