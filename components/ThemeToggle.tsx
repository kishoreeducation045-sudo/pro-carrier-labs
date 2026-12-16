"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";

interface ThemeToggleProps {
  compact?: boolean;
}

export default function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted ? theme === "dark" : false;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="pcl-theme-toggle"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        width: compact ? 52 : 58,
        height: compact ? 28 : 30,
        padding: 3,
        borderRadius: 9999,
        border: "1px solid var(--border-default)",
        background: isDark ? "var(--bg-surface-muted)" : "var(--bg-surface-muted)",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background-color 0.25s ease, border-color 0.25s ease",
      }}
    >
      {/* Background icons */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 7,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: isDark ? "var(--text-muted)" : "var(--accent-gold)",
          opacity: isDark ? 0.55 : 1,
          transition: "opacity 0.25s ease, transform 0.25s ease",
        }}
      >
        <Sun size={13} strokeWidth={2.25} />
      </span>
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          right: 7,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: isDark ? "var(--accent-blue-text)" : "var(--text-muted)",
          opacity: isDark ? 1 : 0.55,
          transition: "opacity 0.25s ease, transform 0.25s ease",
        }}
      >
        <Moon size={13} strokeWidth={2.25} />
      </span>

      {/* Sliding thumb */}
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          zIndex: 1,
          width: compact ? 20 : 22,
          height: compact ? 20 : 22,
          borderRadius: 9999,
          background: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          boxShadow: "var(--shadow-sm)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: isDark ? "var(--accent-blue-text)" : "var(--accent-gold)",
          transform: isDark
            ? `translateX(${compact ? 24 : 28}px) rotate(0deg)`
            : "translateX(0px) rotate(0deg)",
          transition: "transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.25s ease, color 0.25s ease",
        }}
      >
        {isDark ? <Moon size={12} strokeWidth={2.4} /> : <Sun size={12} strokeWidth={2.4} />}
      </span>
    </button>
  );
}
