"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isAdminEmail } from "@/lib/utils";
import MarqueeTicker from "./MarqueeTicker";
import ThemeToggle from "../ThemeToggle";

interface NavbarUser {
  id?: string;
  email?: string | null;
  role?: string;
  app_metadata?: { role?: string; [key: string]: unknown };
  user_metadata?: { role?: string; [key: string]: unknown };
}

interface NavbarProps {
  tickerItems?: string[];
}

export default function Navbar({ tickerItems }: NavbarProps = {}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [user, setUser] = useState<NavbarUser | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        const fullUser: NavbarUser = { ...data.user };
        try {
          const { data: profile } = await supabase
            .from("users")
            .select("role")
            .eq("id", data.user.id)
            .single();
          if (profile?.role) {
            fullUser.role = profile.role;
          }
        } catch {}
        setUser(fullUser);
      } else {
        // Check dev auth cookie
        const match = document.cookie.match(/pcl_dev_auth=([^;]+)/);
        if (match) {
          try {
            const dev = JSON.parse(decodeURIComponent(match[1]));
            setUser(dev);
          } catch {}
        }
      }
    });

    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Workshops", href: "/workshops" },
    { label: "About", href: "/#instructor" },
    { label: "Testimonials", href: "/#testimonials" },
    { label: "FAQ", href: "/#faq" },
    { label: "Contact", href: "/contact" },
  ];

  const isAdmin =
    user &&
    (user.role === "super_admin" ||
      user.role === "admin" ||
      user.role === "course_admin" ||
      user.role === "content_manager" ||
      user.app_metadata?.role === "super_admin" ||
      user.app_metadata?.role === "admin" ||
      user.user_metadata?.role === "super_admin" ||
      user.user_metadata?.role === "admin" ||
      isAdminEmail(user.email));

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {}
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {}
    document.cookie = "pcl_dev_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    window.location.href = "/";
  };

  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        transition: "all 0.3s ease",
      }}
    >
      {/* 1. Marquee Ticker at the top (if items provided) */}
      {tickerItems && tickerItems.length > 0 && (
        <MarqueeTicker items={tickerItems} />
      )}

      {/* 2. Navigation Bar right below ticker */}
      <nav
        style={{
          transition: "background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
          background: isScrolled ? "var(--bg-nav-scrolled)" : "var(--bg-nav)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: "1px solid var(--border-subtle)",
          boxShadow: isScrolled ? "var(--shadow-nav)" : "none",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 1.25rem",
            height: 68,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
          className="navbar-inner"
        >
          {/* Logo */}
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            <img
              src="/logo.jpeg"
              alt="ProCareerLabs Logo"
              width={34}
              height={34}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                objectFit: "contain",
                flexShrink: 0,
              }}
            />
            <span
              className="navbar-logo-text"
              style={{
                fontWeight: 800,
                fontSize: "1.0625rem",
                color: "var(--text-primary)",
                letterSpacing: "-0.02em",
                whiteSpace: "nowrap",
              }}
            >
              Pro<span style={{ color: "var(--accent-blue)" }}>Career</span>Labs
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1.75rem",
            }}
            className="hidden md:flex"
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                style={{
                  color: "var(--text-secondary)",
                  textDecoration: "none",
                  fontWeight: 500,
                  fontSize: "0.9375rem",
                  transition: "color 0.2s",
                }}
                onMouseEnter={(e) =>
                  ((e.target as HTMLElement).style.color = "var(--text-primary)")
                }
                onMouseLeave={(e) =>
                  ((e.target as HTMLElement).style.color = "var(--text-secondary)")
                }
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Action Area */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
            <ThemeToggle compact />
            {user ? (
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                {isAdmin ? (
                  <Link
                    href="/admin"
                    style={{
                      background: "var(--accent-gold-bg)",
                      color: "#0f172a",
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      padding: "0.45rem 1rem",
                      borderRadius: 9999,
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      transition: "all 0.2s",
                    }}
                  >
                    👑 Admin Console
                  </Link>
                ) : (
                  <Link
                    href="/workshops"
                    style={{
                      background: "var(--accent-blue)",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      padding: "0.45rem 1rem",
                      borderRadius: 9999,
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      transition: "all 0.2s",
                    }}
                  >
                    Enroll Now
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  style={{
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    color: "var(--text-secondary)",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    padding: "0.45rem 0.75rem",
                    borderRadius: 9999,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                  className="hidden sm:inline-block"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Link
                  href="/login?next=/"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-default)",
                    color: "var(--text-primary)",
                    fontWeight: 600,
                    fontSize: "0.8125rem",
                    padding: "0.45rem 0.875rem",
                    borderRadius: 9999,
                    textDecoration: "none",
                    whiteSpace: "nowrap",
                    transition: "all 0.2s ease",
                  }}
                  className="hidden sm:inline-flex"
                >
                  Login
                </Link>
                <Link
                  href="/workshops"
                  className="navbar-enroll-btn"
                  style={{
                    background: "var(--accent-blue)",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: "0.8125rem",
                    padding: "0.45rem 1.125rem",
                    borderRadius: 9999,
                    textDecoration: "none",
                    whiteSpace: "nowrap",
                    boxShadow: "var(--shadow-sm)",
                    transition: "all 0.2s",
                  }}
                >
                  Enroll Now
                </Link>
              </div>
            )}

            {/* Mobile menu hamburger toggle */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              style={{
                background: "var(--bg-surface-muted)",
                border: "1px solid var(--border-default)",
                color: "var(--text-primary)",
                cursor: "pointer",
                padding: "0.45rem",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              className="md:hidden"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileOpen && (
          <div
            style={{
              background: "var(--bg-surface)",
              borderTop: "1px solid var(--border-subtle)",
              padding: "1.25rem 1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.875rem",
              boxShadow: "var(--shadow-lg)",
              maxHeight: "calc(100vh - 120px)",
              overflowY: "auto",
            }}
          >
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                style={{
                  color: "var(--text-primary)",
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "1rem",
                  padding: "0.5rem 0",
                  borderBottom: "1px solid var(--border-subtle)",
                }}
                onClick={() => setIsMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginTop: "0.5rem" }}>
              {user ? (
                <>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      style={{
                        background: "var(--accent-gold-bg)",
                        color: "#0f172a",
                        fontWeight: 700,
                        textAlign: "center",
                        padding: "0.75rem",
                        borderRadius: 12,
                        textDecoration: "none",
                        fontSize: "0.9375rem",
                      }}
                      onClick={() => setIsMobileOpen(false)}
                    >
                      👑 Admin Console
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileOpen(false);
                      handleSignOut();
                    }}
                    style={{
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-default)",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      padding: "0.65rem",
                      borderRadius: 12,
                      cursor: "pointer",
                      fontSize: "0.875rem",
                    }}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/login?next=/"
                  style={{
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-default)",
                    color: "var(--text-primary)",
                    fontWeight: 600,
                    textAlign: "center",
                    padding: "0.75rem",
                    borderRadius: 12,
                    textDecoration: "none",
                    fontSize: "0.9375rem",
                  }}
                  onClick={() => setIsMobileOpen(false)}
                >
                  Login to Account
                </Link>
              )}

              <Link
                href="/workshops"
                style={{
                  background: "var(--accent-blue)",
                  color: "#fff",
                  fontWeight: 700,
                  textAlign: "center",
                  padding: "0.8rem",
                  borderRadius: 12,
                  textDecoration: "none",
                  fontSize: "0.9375rem",
                  boxShadow: "var(--shadow-sm)",
                }}
                onClick={() => setIsMobileOpen(false)}
              >
                Enroll Now
              </Link>
            </div>
          </div>
        )}
      </nav>

      <style>{`
        @media (max-width: 768px) {
          .navbar-inner {
            overflow-x: auto !important;
            overflow-y: hidden !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            -ms-overflow-style: none;
            gap: 0.75rem !important;
            flex-wrap: nowrap !important;
          }
          .navbar-inner::-webkit-scrollbar {
            display: none;
          }
          .navbar-inner > * {
            flex-shrink: 0 !important;
          }
        }
        @media (max-width: 380px) {
          .navbar-logo-text {
            font-size: 0.9375rem !important;
          }
          .navbar-enroll-btn {
            padding: 0.4rem 0.75rem !important;
            font-size: 0.75rem !important;
          }
        }
      `}</style>
    </header>
  );
}
