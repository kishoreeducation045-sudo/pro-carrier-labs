import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/utils";

async function verifyAdmin() {
  const supabase = await createClient();
  const adminSupabase = await createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false as const, status: 401 };

  const { data: profile } = await adminSupabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const isAdmin =
    ["admin", "super_admin", "course_admin", "content_manager"].includes(profile?.role) ||
    isAdminEmail(user.email);

  if (!isAdmin) return { ok: false as const, status: 403 };
  return { ok: true as const, adminSupabase };
}

export async function GET() {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  try {
    const [{ data: codes }, { data: usages }] = await Promise.all([
      auth.adminSupabase
        .from("referral_codes")
        .select("*")
        .order("referrals_count", { ascending: false })
        .order("created_at", { ascending: false }),
      auth.adminSupabase
        .from("referral_usages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    return NextResponse.json({
      codes: codes ?? [],
      usages: usages ?? [],
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to load leaderboard";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Referral code ID required" }, { status: 400 });
    }

    const { data: row, error: fetchErr } = await auth.adminSupabase
      .from("referral_codes")
      .select("id, referrals_count")
      .eq("id", id)
      .single();

    if (fetchErr || !row) {
      return NextResponse.json({ error: "Referral record not found" }, { status: 404 });
    }

    const { error: updateErr } = await auth.adminSupabase
      .from("referral_codes")
      .update({ commission_paid_count: row.referrals_count })
      .eq("id", id);

    if (updateErr) throw updateErr;

    return NextResponse.json({ success: true, commission_paid_count: row.referrals_count });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to update payout status";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
