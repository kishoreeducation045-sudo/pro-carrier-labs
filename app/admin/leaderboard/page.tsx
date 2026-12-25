import { createAdminClient } from "@/lib/supabase/server";
import LeaderboardAdminClient, {
  ReferralCodeRow,
  ReferralUsageRow,
} from "./LeaderboardAdminClient";
import { Trophy } from "lucide-react";

export const revalidate = 0;

export default async function AdminLeaderboardPage() {
  const adminSupabase = await createAdminClient();

  let codes: ReferralCodeRow[] = [];
  let usages: ReferralUsageRow[] = [];

  try {
    const [{ data: codeRows }, { data: usageRows }] = await Promise.all([
      adminSupabase
        .from("referral_codes")
        .select("*")
        .order("referrals_count", { ascending: false })
        .order("created_at", { ascending: false }),
      adminSupabase
        .from("referral_usages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    codes = (codeRows ?? []) as ReferralCodeRow[];
    usages = (usageRows ?? []) as ReferralUsageRow[];
  } catch {}

  return (
    <div style={{ padding: "2.5rem 2rem", maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            background: "var(--accent-gold-soft)",
            border: "1px solid var(--accent-gold-border)",
            color: "var(--accent-gold)",
            fontSize: "0.75rem",
            fontWeight: 800,
            padding: "0.25rem 0.625rem",
            borderRadius: 9999,
            marginBottom: "0.5rem",
          }}
        >
          <Trophy size={14} /> REFERRALS &amp; COMMISSIONS
        </div>
        <h1 style={{ fontSize: "2rem", fontWeight: 900, margin: "0 0 0.5rem", letterSpacing: "-0.02em" }}>
          Leaderboard &amp; Referral Codes
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", margin: 0 }}>
          Track all generated referral codes, full leaderboard rankings, ₹20 commissions, and referred student registrations.
        </p>
      </div>

      <LeaderboardAdminClient initialCodes={codes} initialUsages={usages} />
    </div>
  );
}
