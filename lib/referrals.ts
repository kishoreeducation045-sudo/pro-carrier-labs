import type { SupabaseClient } from "@supabase/supabase-js";

export const MASTER_COUPON = "LAUNCH10";
export const COMMISSION_PER_REFERRAL_INR = 20;

export function calculateDiscountedPrice(
  originalPrice: number,
  customDiscountInr?: number | null
): number {
  const base = Number(originalPrice);
  if (customDiscountInr !== undefined && customDiscountInr !== null && !Number.isNaN(Number(customDiscountInr))) {
    return Math.max(1, Math.round(base - Number(customDiscountInr)));
  }
  return Math.ceil(base * 0.9);
}

export function getNamePrefix(fullName: string): string {
  const letters = fullName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  if (letters.length >= 3) return letters.slice(0, 3);
  return (letters + "XXX").slice(0, 3);
}

export function buildReferralCode(prefix: string, numSuffix?: number): string {
  return numSuffix !== undefined
    ? `${prefix}${numSuffix}-LAUNCH10`
    : `${prefix}-LAUNCH10`;
}

export async function findPaidEnrollmentForWorkshop(
  adminSupabase: SupabaseClient,
  email: string,
  courseId: string
): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !courseId) return false;

  const { data: tx } = await adminSupabase
    .from("transactions")
    .select("id")
    .eq("student_email", cleanEmail)
    .eq("course_id", courseId)
    .eq("status", "success")
    .limit(1)
    .maybeSingle();

  return Boolean(tx);
}

export async function previewReferralCodeForUser(
  adminSupabase: SupabaseClient,
  fullName: string,
  email: string
): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail) {
    const { data: existing } = await adminSupabase
      .from("referral_codes")
      .select("code")
      .eq("owner_email", cleanEmail)
      .maybeSingle();
    if (existing?.code) return existing.code;
  }

  const prefix = getNamePrefix(fullName);
  const baseCode = buildReferralCode(prefix);

  const { data: baseTaken } = await adminSupabase
    .from("referral_codes")
    .select("id")
    .eq("code", baseCode)
    .maybeSingle();

  if (!baseTaken) return baseCode;

  for (let i = 0; i < 8; i++) {
    const num = Math.floor(10 + Math.random() * 90);
    const candidate = buildReferralCode(prefix, num);
    const { data: taken } = await adminSupabase
      .from("referral_codes")
      .select("id")
      .eq("code", candidate)
      .maybeSingle();
    if (!taken) return candidate;
  }

  return buildReferralCode(prefix, Math.floor(100 + Math.random() * 900));
}

export async function ensureActiveReferralCode(
  adminSupabase: SupabaseClient,
  params: { email: string; fullName: string; phone?: string }
): Promise<string> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim() || cleanEmail.split("@")[0] || "Learner";
  const cleanPhone = (params.phone || "").trim();

  const { data: existing } = await adminSupabase
    .from("referral_codes")
    .select("code")
    .eq("owner_email", cleanEmail)
    .maybeSingle();

  if (existing?.code) return existing.code;

  const prefix = getNamePrefix(cleanName);
  const candidates = [
    buildReferralCode(prefix),
    ...Array.from({ length: 6 }, () =>
      buildReferralCode(prefix, Math.floor(10 + Math.random() * 90))
    ),
    buildReferralCode(prefix, Math.floor(1000 + Math.random() * 9000)),
  ];

  for (const candidate of candidates) {
    const { data: inserted, error } = await adminSupabase
      .from("referral_codes")
      .insert({
        code: candidate,
        owner_email: cleanEmail,
        owner_name: cleanName,
        owner_phone: cleanPhone,
        referrals_count: 0,
        commission_paid_count: 0,
      })
      .select("code")
      .single();

    if (!error && inserted?.code) {
      return inserted.code;
    }
  }

  return candidates[candidates.length - 1];
}

export async function recordReferralUsageAndCredit(
  adminSupabase: SupabaseClient,
  params: {
    usedCode: string;
    buyerEmail: string;
    buyerName: string;
    buyerPhone?: string;
    courseId: string;
    courseTitle: string;
    originalPrice: number;
    discountedPrice: number;
    paymentId: string;
  }
): Promise<void> {
  const cleanCode = params.usedCode.trim().toUpperCase();
  const cleanBuyerEmail = params.buyerEmail.trim().toLowerCase();
  if (!cleanCode || !params.paymentId) return;

  // Idempotency check
  const { data: existingUsage } = await adminSupabase
    .from("referral_usages")
    .select("id")
    .eq("payment_id", params.paymentId)
    .maybeSingle();

  if (existingUsage) return;

  let referrerEmail: string | null = null;
  let referrerId: string | null = null;
  let currentCount = 0;
  let commissionInr = COMMISSION_PER_REFERRAL_INR;
  let offerNote = "";

  if (cleanCode !== MASTER_COUPON) {
    let owner: {
      id: string;
      owner_email: string;
      referrals_count: number;
      commission_inr?: number | null;
      offer_note?: string;
    } | null = null;

    const { data, error: ownerErr } = await adminSupabase
      .from("referral_codes")
      .select("id, owner_email, referrals_count, commission_inr, offer_note")
      .eq("code", cleanCode)
      .maybeSingle();

    if (ownerErr && /column|schema cache/i.test(ownerErr.message || "")) {
      const fallback = await adminSupabase
        .from("referral_codes")
        .select("id, owner_email, referrals_count")
        .eq("code", cleanCode)
        .maybeSingle();
      owner = fallback.data;
    } else {
      owner = data;
    }

    if (owner) {
      offerNote = owner.offer_note || "";
      const isPlatformCoupon = owner.owner_email.endsWith("@procareerlabs.internal");
      if (!isPlatformCoupon && owner.owner_email !== cleanBuyerEmail) {
        referrerEmail = owner.owner_email;
        referrerId = owner.id;
        currentCount = Number(owner.referrals_count || 0);
        if (owner.commission_inr !== null && owner.commission_inr !== undefined) {
          commissionInr = Number(owner.commission_inr);
        }
      }
    }
  }

  const { error: usageErr } = await adminSupabase.from("referral_usages").insert({
    referral_code: cleanCode,
    referrer_email: referrerEmail,
    buyer_email: cleanBuyerEmail,
    buyer_name: params.buyerName.trim(),
    buyer_phone: (params.buyerPhone || "").trim(),
    course_id: params.courseId,
    course_title: params.courseTitle,
    original_price: params.originalPrice,
    discounted_price: params.discountedPrice,
    commission_inr: referrerEmail ? commissionInr : 0,
    offer_note: offerNote,
    payment_id: params.paymentId,
  });

  if (usageErr && /column|schema cache/i.test(usageErr.message || "")) {
    await adminSupabase.from("referral_usages").insert({
      referral_code: cleanCode,
      referrer_email: referrerEmail,
      buyer_email: cleanBuyerEmail,
      buyer_name: params.buyerName.trim(),
      buyer_phone: (params.buyerPhone || "").trim(),
      course_id: params.courseId,
      course_title: params.courseTitle,
      original_price: params.originalPrice,
      discounted_price: params.discountedPrice,
      commission_inr: referrerEmail ? commissionInr : 0,
      payment_id: params.paymentId,
    });
  }

  if (referrerId) {
    await adminSupabase
      .from("referral_codes")
      .update({ referrals_count: currentCount + 1 })
      .eq("id", referrerId);
  }
}
