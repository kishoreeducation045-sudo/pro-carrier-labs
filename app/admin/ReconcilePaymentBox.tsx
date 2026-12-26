"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";

export default function ReconcilePaymentBox() {
  const router = useRouter();
  const [paymentId, setPaymentId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [resendIfExists, setResendIfExists] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentId.trim()) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/admin/reconcile-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: paymentId.trim(),
          couponCode: couponCode.trim().toUpperCase(),
          resendIfExists,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ ok: false, text: data.error || "Failed to sync payment." });
      } else {
        setResult({ ok: data.success !== false, text: data.message });
        if (data.success !== false) {
          setPaymentId("");
          setCouponCode("");
        }
        router.refresh();
      }
    } catch {
      setResult({ ok: false, text: "Network error while syncing payment." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 16,
        padding: "1.25rem 1.5rem",
        marginTop: "1.5rem",
      }}
    >
      <div style={{ marginBottom: "0.75rem" }}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 800, margin: "0 0 0.25rem", color: "var(--text-primary)" }}>
          Sync Missed Razorpay Payment
        </h3>
        <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", margin: 0 }}>
          Paste any captured Razorpay Payment ID (e.g. <code>pay_UGcmiZWKJvwgdC</code>) to record it, credit referrals, update Google Sheets, and send the confirmation email.
        </p>
      </div>

      <form onSubmit={handleSync} style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap", alignItems: "center" }}>
        <input
          type="text"
          required
          value={paymentId}
          onChange={(e) => setPaymentId(e.target.value)}
          placeholder="Razorpay Payment ID (pay_...)"
          style={{
            flex: "1 1 240px",
            background: "var(--bg-surface-muted)",
            border: "1px solid var(--border-default)",
            borderRadius: 10,
            padding: "0.65rem 0.875rem",
            color: "var(--text-primary)",
            fontSize: "0.875rem",
            fontFamily: "monospace",
          }}
        />
        <input
          type="text"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          placeholder="Referral Code (Optional override)"
          style={{
            flex: "0 1 220px",
            background: "var(--bg-surface-muted)",
            border: "1px solid var(--border-default)",
            borderRadius: 10,
            padding: "0.65rem 0.875rem",
            color: "var(--text-primary)",
            fontSize: "0.875rem",
            textTransform: "uppercase",
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.4rem",
            background: "#1e6fff",
            color: "#ffffff",
            border: "none",
            borderRadius: 10,
            padding: "0.6875rem 1.125rem",
            fontSize: "0.875rem",
            fontWeight: 700,
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          {loading ? "Syncing..." : "Sync & Send Email"}
        </button>
      </form>

      <label
        style={{
          marginTop: "0.625rem",
          display: "inline-flex",
          alignItems: "center",
          gap: "0.4rem",
          fontSize: "0.75rem",
          color: "var(--text-secondary)",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={resendIfExists}
          onChange={(e) => setResendIfExists(e.target.checked)}
        />
        Resend confirmation email even if payment is already synced
      </label>

      {result && (
        <div
          style={{
            marginTop: "0.75rem",
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
            fontSize: "0.8125rem",
            fontWeight: 600,
            color: result.ok ? "#10b981" : "#ef4444",
          }}
        >
          {result.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          {result.text}
        </div>
      )}
    </div>
  );
}
