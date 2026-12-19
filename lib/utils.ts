import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format price in INR */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Format date as "03 May 2025" */
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

/** Format datetime as "03 May, 7:00 PM" */
export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(date));
}

/** Slugify a string */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

/** Generate a unique student ID — format: PCL-YYYY-NNNNN */
export function generateStudentId(seq: number): string {
  const year = new Date().getFullYear();
  const num = String(seq).padStart(5, "0");
  return `PCL-${year}-${num}`;
}

/** Truncate text */
export function truncate(str: string, length: number): string {
  return str.length > length ? str.slice(0, length) + "..." : str;
}

/** Known admin emails — hardcoded fallback */
const HARDCODED_ADMIN_EMAILS = [
  "admin@procareerlabs.com",
  "mahalakshmi.education1589@gmail.com",
  "mahalakshmi.education8915@gmail.com",
  "neeraj.4all.kr@gmail.com",
  "procareerlab@gmail.com",
];

/** All admin emails (hardcoded + from env NEXT_PUBLIC_ADMIN_EMAILS) */
export function getAdminEmails(): string[] {
  const envEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...HARDCODED_ADMIN_EMAILS, ...envEmails])];
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return getAdminEmails().includes(clean);
}

/** Countdown timer values from a target date */
export function getCountdown(targetDate: string | Date) {
  const now = new Date().getTime();
  const target = new Date(targetDate).getTime();
  const diff = Math.max(0, target - now);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds, expired: diff === 0 };
}

/** Validate Indian phone number */
export function isValidPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.replace(/\D/g, ""));
}

/**
 * Convert a Google Drive share link into a direct image URL.
 * Supports formats:
 *   https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *   https://drive.google.com/open?id=FILE_ID
 *   https://drive.google.com/uc?id=FILE_ID
 * Returns the original URL unchanged if it is not a recognised Drive link.
 */
export function formatGoogleDriveUrl(url: string): string {
  if (!url) return url;

  // Already a direct lh3 or thumbnail URL — ensure reasonable width cap
  if (url.includes("lh3.googleusercontent.com")) {
    return /=[ws]\d+/.test(url) ? url : `${url}=w800`;
  }
  if (url.includes("drive.google.com/thumbnail")) {
    return url;
  }

  // Extract file ID from /file/d/FILE_ID/
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w800`;
  }

  // Extract file ID from ?id=FILE_ID or &id=FILE_ID
  const queryMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryMatch) {
    return `https://drive.google.com/thumbnail?id=${queryMatch[1]}&sz=w800`;
  }

  return url;
}
