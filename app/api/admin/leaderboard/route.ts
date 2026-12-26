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

export async function POST(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const codeType = body.codeType === "coupon" ? "coupon" : "referral";
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const ownerName =
      codeType === "coupon"
        ? "Platform Coupon"
        : String(body.owner_name || "").trim();
    const ownerEmail =
      codeType === "coupon"
        ? `coupon+${code.toLowerCase()}@procareerlabs.internal`
        : String(body.owner_email || "").trim().toLowerCase();
    const ownerPhone = codeType === "coupon" ? "" : String(body.owner_phone || "").trim();
    const offerNote = String(body.offer_note || "").trim();

    const rawDiscount = body.discount_inr;
    const discountInr =
      rawDiscount !== undefined && rawDiscount !== null && String(rawDiscount).trim() !== ""
        ? Math.max(0, Math.round(Number(rawDiscount)))
        : null;

    const rawCommission = body.commission_inr;
    const commissionInr =
      codeType === "coupon"
        ? 0
        : rawCommission !== undefined && rawCommission !== null && String(rawCommission).trim() !== ""
          ? Math.max(0, Math.round(Number(rawCommission)))
          : null;

    const rawMaxUses = body.max_uses;
    const maxUses =
      rawMaxUses !== undefined && rawMaxUses !== null && String(rawMaxUses).trim() !== ""
        ? Math.max(1, Math.round(Number(rawMaxUses)))
        : null;

    if (!code) {
      return NextResponse.json(
        { error: codeType === "coupon" ? "Coupon code is required." : "Referral code is required." },
        { status: 400 }
      );
    }
    if (code === "LAUNCH10") {
      return NextResponse.json(
        { error: "LAUNCH10 is the built-in master coupon and cannot be duplicated." },
        { status: 400 }
      );
    }
    if (codeType === "coupon" && discountInr === null) {
      return NextResponse.json({ error: "Discount amount (₹) is required for coupon codes." }, { status: 400 });
    }
    if (codeType === "referral" && !ownerName) {
      return NextResponse.json({ error: "Owner name is required." }, { status: 400 });
    }
    if (codeType === "referral" && (!ownerEmail || !ownerEmail.includes("@"))) {
      return NextResponse.json({ error: "Valid owner email is required." }, { status: 400 });
    }
    if (discountInr !== null && Number.isNaN(discountInr)) {
      return NextResponse.json({ error: "Custom discount must be a valid number." }, { status: 400 });
    }
    if (commissionInr !== null && Number.isNaN(commissionInr)) {
      return NextResponse.json({ error: "Custom commission must be a valid number." }, { status: 400 });
    }
    if (maxUses !== null && Number.isNaN(maxUses)) {
      return NextResponse.json({ error: "Max uses must be a valid number (1 or more)." }, { status: 400 });
    }

    const [{ data: existingCode }, { data: existingOwner }] = await Promise.all([
      auth.adminSupabase.from("referral_codes").select("id").eq("code", code).maybeSingle(),
      auth.adminSupabase.from("referral_codes").select("id, code").eq("owner_email", ownerEmail).maybeSingle(),
    ]);

    if (existingCode) {
      return NextResponse.json({ error: `Referral code "${code}" already exists.` }, { status: 409 });
    }
    if (existingOwner) {
      return NextResponse.json(
        { error: `This email already owns referral code "${existingOwner.code}".` },
        { status: 409 }
      );
    }

    const insertPayload: Record<string, unknown> = {
      code,
      owner_name: ownerName,
      owner_email: ownerEmail,
      owner_phone: ownerPhone,
      referrals_count: 0,
      commission_paid_count: 0,
      discount_inr: discountInr,
      commission_inr: commissionInr,
      max_uses: maxUses,
      offer_note: offerNote,
    };

    let { data: created, error: insertErr } = await auth.adminSupabase
      .from("referral_codes")
      .insert(insertPayload)
      .select("*")
      .single();

    if (insertErr && /column|schema cache/i.test(insertErr.message || "")) {
      if (discountInr !== null || commissionInr !== null || maxUses !== null || offerNote) {
        return NextResponse.json(
          {
            error:
              "New coupon columns (such as max_uses) are missing in Supabase. Please run: alter table public.referral_codes add column if not exists max_uses integer;",
          },
          { status: 400 }
        );
      }
      const fallbackRes = await auth.adminSupabase
        .from("referral_codes")
        .insert({
          code,
          owner_name: ownerName,
          owner_email: ownerEmail,
          owner_phone: ownerPhone,
          referrals_count: 0,
          commission_paid_count: 0,
        })
        .select("*")
        .single();
      created = fallbackRes.data;
      insertErr = fallbackRes.error;
    }

    if (insertErr) {
      return NextResponse.json(
        { error: insertErr.message || "Failed to create referral code" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, code: created });
  } catch (error: unknown) {
    const msg =
      error instanceof Error
        ? error.message
        : (error as { message?: string } | null)?.message || "Failed to create referral code";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  try {
    const id = request.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      return NextResponse.json({ error: "Referral code ID is required." }, { status: 400 });
    }

    const { error: deleteErr } = await auth.adminSupabase
      .from("referral_codes")
      .delete()
      .eq("id", id);

    if (deleteErr) throw deleteErr;

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to delete referral code";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
