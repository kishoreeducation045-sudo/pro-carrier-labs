"use client";
import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "@/components/ThemeToggle";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

import { useEffect } from "react";
import { isAdminEmail } from "@/lib/utils";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(urlError ? decodeURIComponent(urlError) : "");

  const supabase = createClient();

  useEffect(() => {
    // Check if URL has hash errors like #error=server_error&error_description=...
    if (typeof window !== "undefined" && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const desc = hashParams.get("error_description");
      const err = hashParams.get("error");
      if (desc) {
        setError(decodeURIComponent(desc.replace(/\+/g, " ")));
      } else if (err) {
        setError(decodeURIComponent(err.replace(/\+/g, " ")));
      }
    }
  }, []);

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (err) {
        setError(err.message);
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || "Failed to initialize Google login.");
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        // Determine whether user is admin
        let isAdmin =
          isAdminEmail(data.user.email) ||
          Boolean(
            data.user.app_metadata?.role &&
              ["admin", "super_admin", "course_admin", "content_manager"].includes(
                data.user.app_metadata.role
              )
          ) ||
          Boolean(
            data.user.user_metadata?.role &&
              ["admin", "super_admin", "course_admin", "content_manager"].includes(
                data.user.user_metadata.role
              )
          );

        if (!isAdmin) {
          // Check assigned role in public.users
          try {
            const { data: profile } = await supabase
              .from("users")
              .select("role")
              .eq("id", data.user.id)
              .single();

            if (
              profile &&
              ["admin", "super_admin", "course_admin", "content_manager"].includes(profile.role)
            ) {
              isAdmin = true;
            }
          } catch {}
        }

        const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
        if (isAdmin) {
          // When signed in with admin account, open the admin portal (or requested next page)
          window.location.href = safeNext || "/admin";
          return;
        }

        // Anyone else (non-admin), return to requested page or main page
        window.location.href = safeNext || "/";
      } else {
        setError("Invalid credentials. Please try again.");
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || "Failed to sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-page)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
        position: "relative",
      }}
    >
      <div style={{ position: "fixed", top: "1.25rem", right: "1.25rem", zIndex: 20 }}>
        <ThemeToggle />
      </div>

      <div style={{ width: "100%", maxWidth: 440, position: "relative", zIndex: 1 }}>
        {/* Logo */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            textDecoration: "none",
            justifyContent: "center",
            marginBottom: "2rem",
          }}
        >
          <img
            src="/logo.jpeg"
            alt="ProCareerLabs Logo"
            width={40}
            height={40}
            style={{
              width: 40,
              height: 40,
              borderRadius: 11,
              objectFit: "contain",
            }}
          />
          <span style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
            Pro<span style={{ color: "var(--accent-blue)" }}>Career</span>Labs
          </span>
        </Link>

        {/* Card */}
        <div
          className="login-card"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 20,
            padding: "2.5rem",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          <h1
            style={{
              fontSize: "1.75rem",
              fontWeight: 800,
              color: "var(--text-primary)",
              margin: "0 0 0.375rem",
              letterSpacing: "-0.02em",
            }}
          >
            Welcome back
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: "0 0 1.75rem", fontSize: "0.9375rem" }}>
            Sign in to continue learning
          </p>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
              background: "var(--bg-surface-muted)",
              border: "1px solid var(--border-default)",
              borderRadius: 12,
              padding: "0.875rem",
              color: "var(--text-primary)",
              fontWeight: 600,
              fontSize: "0.9375rem",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.2s",
              marginBottom: "1.5rem",
            }}
          >
            <GoogleIcon />
            Continue with Google
          </button>

          {/* Divider */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
            <span style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>or with email</span>
            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
          </div>

          {/* Error Banner */}
          {error && (
            <div
              style={{
                background: "var(--accent-red-soft)",
                border: "1px solid var(--accent-red-border)",
                borderRadius: 10,
                padding: "0.75rem 1rem",
                color: "var(--accent-red)",
                fontSize: "0.875rem",
                marginBottom: "1.25rem",
                lineHeight: 1.5,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleEmailLogin} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Email Field */}
            <div>
              <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.875rem", fontWeight: 500, marginBottom: "0.5rem" }}>
                Email address
              </label>
              <div style={{ position: "relative" }}>
                <Mail size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="input-field"
                  style={{ paddingLeft: "2.75rem" }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <label style={{ color: "var(--text-secondary)", fontSize: "0.875rem", fontWeight: 500 }}>Password</label>
                <Link href="/forgot-password" style={{ color: "var(--accent-blue-text)", fontSize: "0.8125rem", textDecoration: "none" }}>
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field"
                  style={{ paddingLeft: "2.75rem", paddingRight: "3rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: 14,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "#64748b",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                background: loading ? "rgba(30,111,255,0.5)" : "#1e6fff",
                color: "#fff",
                fontWeight: 700,
                fontSize: "1rem",
                padding: "0.9375rem",
                borderRadius: 12,
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s",
                marginTop: "0.5rem",
              }}
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </form>

          <p style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "0.875rem", marginTop: "1.5rem" }}>
            Don't have an account?{" "}
            <Link href={`/signup?next=${encodeURIComponent(next)}`} style={{ color: "var(--accent-blue-text)", fontWeight: 600, textDecoration: "none" }}>
              Create one free
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 480px) {
          .login-card {
            padding: 1.5rem 1.15rem !important;
            border-radius: 18px !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "var(--bg-page)" }} />}>
      <LoginForm />
    </Suspense>
  );
}
