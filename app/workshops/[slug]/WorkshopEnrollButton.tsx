"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Zap, Shield, MessageSquare, X } from "lucide-react";
import { initiateCourseCheckout } from "@/lib/checkout";
import { createClient } from "@/lib/supabase/client";

interface WorkshopEnrollButtonProps {
  workshopId: string;
  workshopTitle: string;
  price: number;
}

export default function WorkshopEnrollButton({
  workshopId,
  workshopTitle,
  price,
}: WorkshopEnrollButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  // Registration Fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");

  // Referral / Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    appliedCode: string;
    originalPrice: number;
    discountedPrice: number;
    discountLabel?: string;
    previewReferralCode: string;
  } | null>(null);

  const effectivePrice = appliedCoupon ? appliedCoupon.discountedPrice : price;

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        const userEmail = data.user.email.toLowerCase();
        setSignedInEmail(userEmail);
        setEmail(userEmail);
        const metaName = data.user.user_metadata?.full_name || data.user.user_metadata?.name;
        if (metaName) setFullName((prev) => prev || String(metaName));
      } else {
        const match = document.cookie.match(/pcl_dev_auth=([^;]+)/);
        if (match) {
          try {
            const dev = JSON.parse(decodeURIComponent(match[1]));
            if (dev?.email) {
              setSignedInEmail(String(dev.email).toLowerCase());
              setEmail(String(dev.email).toLowerCase());
              if (dev.full_name) setFullName((prev) => prev || String(dev.full_name));
            }
          } catch {}
        }
      }
    });
  }, []);

  const handleStartCheckout = async () => {
    if (!signedInEmail) {
      // Double-check session before redirecting
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (data.user?.email) {
        const userEmail = data.user.email.toLowerCase();
        setSignedInEmail(userEmail);
        setEmail(userEmail);
        setShowModal(true);
        return;
      }
      const nextUrl = typeof window !== "undefined" ? window.location.pathname : "/workshops";
      router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
      return;
    }
    setEmail(signedInEmail);
    setShowModal(true);
  };

  const handleApplyCoupon = async () => {
    const cleanCode = couponInput.trim().toUpperCase();
    if (!cleanCode) {
      setCouponError("Please enter a referral or coupon code.");
      return;
    }
    setApplyingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/referrals/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          courseId: workshopId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(data.error || "Invalid referral code.");
      } else {
        setAppliedCoupon({
          appliedCode: data.appliedCode,
          originalPrice: data.originalPrice,
          discountedPrice: data.discountedPrice,
          discountLabel: data.discountLabel,
          previewReferralCode: data.previewReferralCode,
        });
      }
    } catch {
      setCouponError("Unable to verify referral code. Please try again.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await initiateCourseCheckout({
        courseId: workshopId,
        courseTitle: workshopTitle,
        additionalStudentData: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          city: city.trim(),
          couponCode: appliedCoupon?.appliedCode || "",
        },
        onError: (err) => {
          setLoading(false);
          alert(`Checkout error: ${err.message || "Failed to launch payment"}`);
        },
        onClose: () => {
          setLoading(false);
        },
      });
    } catch (err: unknown) {
      setLoading(false);
      alert(err instanceof Error ? err.message : "Something went wrong launching payment");
    }
  };

  return (
    <>
      <button
        onClick={handleStartCheckout}
        disabled={loading}
        style={{
          width: "100%",
          background: "var(--accent-blue)",
          color: "#ffffff",
          fontWeight: 800,
          fontSize: "1.0625rem",
          padding: "1.125rem",
          borderRadius: 12,
          border: "none",
          cursor: loading ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.625rem",
          boxShadow: "var(--shadow-sm)",
          transition: "all 0.2s",
        }}
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Preparing Workshop Seat...
          </>
        ) : (
          <>
            <Zap size={18} fill="#fff" /> Enroll in Workshop — ₹{price} <ArrowRight size={18} />
          </>
        )}
      </button>

      {/* Student Registration Modal */}
      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "var(--bg-overlay)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
          }}
          onClick={() => setShowModal(false)}
        >
          <div
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 20,
              maxWidth: 480,
              width: "100%",
              padding: "2rem",
              boxShadow: "var(--shadow-lg)",
              position: "relative",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
              <div>
                <span
                  style={{
                    background: "var(--accent-blue-soft)",
                    color: "var(--accent-blue-text)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    padding: "0.2rem 0.5rem",
                    borderRadius: 9999,
                    display: "inline-block",
                    marginBottom: "0.375rem",
                  }}
                >
                  Direct Registration
                </span>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
                  Enter Your Details to Join
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: "0 0 1.25rem", lineHeight: 1.5 }}>
              Your details are used to issue your verified <strong>Student ID</strong>, grant <strong>WhatsApp Workshop Access</strong>, and send the live session link.
            </p>

            <form onSubmit={handleProceedToPayment} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", color: "var(--text-primary)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="input-field"
                />
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-primary)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  Email Address * (Signed-in Account)
                </label>
                <input
                  type="email"
                  required
                  readOnly={Boolean(signedInEmail)}
                  value={email}
                  onChange={(e) => {
                    if (!signedInEmail) setEmail(e.target.value);
                  }}
                  placeholder="e.g. rahul@example.com"
                  className="input-field"
                  style={signedInEmail ? { opacity: 0.85, cursor: "not-allowed" } : undefined}
                />
                {signedInEmail && (
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Confirmation &amp; WhatsApp link will be sent to this signed-in email.
                  </p>
                )}
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  WhatsApp / Contact Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.75rem 1rem",
                    color: "var(--text-primary)",
                    fontSize: "0.9375rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru / Mumbai / Delhi"
                  style={{
                    width: "100%",
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    borderRadius: 10,
                    padding: "0.75rem 1rem",
                    color: "var(--text-primary)",
                    fontSize: "0.9375rem",
                  }}
                />
              </div>

              {/* Referral / Coupon Code */}
              <div>
                <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem" }}>
                  Referral / Coupon Code
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError("");
                      if (appliedCoupon) setAppliedCoupon(null);
                    }}
                    style={{
                      flex: 1,
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      borderRadius: 10,
                      padding: "0.75rem 1rem",
                      color: "var(--text-primary)",
                      fontSize: "0.9375rem",
                      textTransform: "uppercase",
                      fontWeight: 600,
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon}
                    style={{
                      background: "var(--accent-blue-soft)",
                      color: "var(--accent-blue-text)",
                      border: "1px solid var(--accent-blue-border)",
                      borderRadius: 10,
                      padding: "0 1.125rem",
                      fontWeight: 700,
                      fontSize: "0.875rem",
                      cursor: applyingCoupon ? "not-allowed" : "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {applyingCoupon ? "Checking..." : "Apply"}
                  </button>
                </div>

                {couponError && (
                  <p style={{ margin: "0.375rem 0 0", fontSize: "0.75rem", color: "#ef4444", fontWeight: 600 }}>
                    {couponError}
                  </p>
                )}

                {appliedCoupon && (
                  <div
                    role="status"
                    style={{
                      marginTop: "0.625rem",
                      padding: "0.75rem 0.875rem",
                      borderRadius: 10,
                      background: "rgba(16, 185, 129, 0.12)",
                      border: "1px solid rgba(16, 185, 129, 0.35)",
                      color: "var(--text-primary)",
                      fontSize: "0.8125rem",
                      lineHeight: 1.5,
                    }}
                  >
                    <strong style={{ color: "#10b981", display: "block", marginBottom: "0.2rem" }}>
                      {appliedCoupon.discountLabel || "10% Off"} Applied ({appliedCoupon.appliedCode}) — Pay ₹{appliedCoupon.discountedPrice} instead of ₹{appliedCoupon.originalPrice}!
                    </strong>
                    <span>
                      Your referral code: <code style={{ fontWeight: 800, color: "var(--accent-blue-text)" }}>{appliedCoupon.previewReferralCode}</code>
                      {" "}(activates once payment is completed — earn ₹20 per referral!).
                    </span>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontSize: "0.75rem",
                  color: "#10b981",
                  background: "rgba(16,185,129,0.08)",
                  border: "1px solid rgba(16,185,129,0.2)",
                  padding: "0.5rem 0.75rem",
                  borderRadius: 8,
                }}
              >
                <MessageSquare size={14} />
                Instant private WhatsApp community link provided right after enrollment!
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: "0.5rem",
                  width: "100%",
                  background: "linear-gradient(135deg, #1e6fff, #1658d4)",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "1rem",
                  padding: "0.875rem",
                  borderRadius: 12,
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  boxShadow: "0 4px 16px rgba(30, 111, 255, 0.4)",
                }}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} fill="#fff" />}
                {loading ? "Processing..." : `Proceed to Pay ₹${effectivePrice}`}
              </button>

              <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem", margin: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem" }}>
                <Shield size={12} /> 100% Secure Checkout via Razorpay · UPI, Cards, Netbanking
              </p>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
