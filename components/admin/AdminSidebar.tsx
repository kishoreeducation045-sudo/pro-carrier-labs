"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  Users,
  UserCheck,
  Receipt,
  RotateCcw,
  Shield,
  LogOut,
  ExternalLink,
  LayoutTemplate,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "../ThemeToggle";

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {}
    document.cookie = "pcl_dev_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    window.location.href = "/login";
  };

  const navItems = [
    { name: "Analytics Overview", href: "/admin", icon: <LayoutDashboard size={18} /> },
    { name: "Homepage and Workshop", href: "/admin/cohort", icon: <Calendar size={18} />, highlight: true },
    { name: "Changes in Website", href: "/admin/website-content", icon: <LayoutTemplate size={18} /> },
    { name: "Workshop Management", href: "/admin/workshops", icon: <BookOpen size={18} /> },
    { name: "Users & Details", href: "/admin/users", icon: <UserCheck size={18} /> },
    { name: "Leaderboard", href: "/admin/leaderboard", icon: <Trophy size={18} /> },
    { name: "Students & UTRs", href: "/admin/students", icon: <Receipt size={18} /> },
    { name: "Refunds & Invoices", href: "/admin/refunds", icon: <RotateCcw size={18} /> },
    { name: "Admin Roles", href: "/admin/admins", icon: <Shield size={18} /> },
  ];

  return (
    <aside
      style={{
        width: 260,
        background: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border-subtle)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "100vh",
        padding: "1.5rem 1rem",
        position: "sticky",
        top: 0,
      }}
    >
      <div>
        {/* Brand */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            textDecoration: "none",
            padding: "0 0.75rem 1.5rem",
            borderBottom: "1px solid var(--border-subtle)",
            marginBottom: "1.5rem",
          }}
        >
          <img
            src="/logo.jpeg"
            alt="ProCareerLabs Logo"
            width={34}
            height={34}
            style={{ width: 34, height: 34, borderRadius: 8, objectFit: "contain" }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: "1.0625rem", color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
              Pro<span style={{ color: "var(--accent-blue)" }}>Career</span>Labs
            </div>
            <div style={{ fontSize: "0.6875rem", color: "var(--accent-gold)", fontWeight: 700, letterSpacing: "0.08em" }}>
              ADMIN CONSOLE
            </div>
          </div>
        </Link>

        {/* Navigation Items */}
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.625rem 0.875rem",
                  borderRadius: 10,
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  textDecoration: "none",
                  color: isActive ? "var(--accent-blue-text)" : "var(--text-secondary)",
                  background: isActive ? "var(--accent-blue-soft)" : "transparent",
                  border: isActive ? "1px solid var(--accent-blue-border)" : "1px solid transparent",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                  <span style={{ color: isActive ? "var(--accent-blue)" : "var(--text-muted)" }}>{item.icon}</span>
                  <span>{item.name}</span>
                </div>
                {item.highlight && (
                  <span
                    style={{
                      fontSize: "0.625rem",
                      background: "var(--accent-gold-soft)",
                      color: "var(--accent-gold)",
                      fontWeight: 800,
                      padding: "0.15rem 0.4rem",
                      borderRadius: 4,
                    }}
                  >
                    LIVE
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Shortcuts */}
      <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.25rem 0.875rem 0.75rem" }}>
          <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", fontWeight: 600 }}>Theme</span>
          <ThemeToggle compact />
        </div>
        <Link
          href="/"
          target="_blank"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.5rem 0.875rem",
            color: "var(--text-secondary)",
            fontSize: "0.8125rem",
            textDecoration: "none",
            borderRadius: 8,
            marginBottom: "0.5rem",
          }}
        >
          <span>View Public Site</span>
          <ExternalLink size={14} />
        </Link>

        <button
          onClick={handleSignOut}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.625rem 0.875rem",
            background: "var(--accent-red-soft)",
            border: "1px solid var(--accent-red-border)",
            color: "var(--accent-red)",
            borderRadius: 8,
            fontSize: "0.8125rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
