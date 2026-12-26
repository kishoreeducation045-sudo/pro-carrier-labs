import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  MASTER_COUPON,
  calculateDiscountedPrice,
  findPaidEnrollmentForWorkshop,
  previewReferralCodeForUser,
} from "@/lib/referrals";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const courseId = String(body.courseId || "").trim();

    if (!code) {
      return NextResponse.json({ error: "Please enter a referral or coupon code." }, { status: 400 });
    }
    if (!courseId) {
      return NextResponse.json({ error: "Workshop ID is required." }, { status: 400 });
    }

    const adminSupabase = await createAdminClient();

    if (email) {
      const alreadyPaid = await findPaidEnrollmentForWorkshop(adminSupabase, email, courseId);
      if (alreadyPaid) {
        return NextResponse.json(
          { error: "This email is already registered for this workshop." },
          { status: 409 }
        );
      }
    }

    const { data: course } = await adminSupabase
      .from("courses")
      .select("id, price_inr")
      .eq("id", courseId)
      .maybeSingle();

    if (!course) {
      return NextResponse.json({ error: "Workshop not found." }, { status: 404 });
    }

    let isValid = code === MASTER_COUPON;
    let customDiscountInr: number | null = null;

    if (!isValid) {
      let refCode: {
        code: string;
        owner_email: string;
        discount_inr?: number | null;
        max_uses?: number | null;
      } | null = null;
      const { data, error: refErr } = await adminSupabase
        .from("referral_codes")
        .select("code, owner_email, discount_inr, max_uses")
        .eq("code", code)
        .maybeSingle();

      if (refErr && /column|schema cache/i.test(refErr.message || "")) {
        const fallback = await adminSupabase
          .from("referral_codes")
          .select("code, owner_email, discount_inr")
          .eq("code", code)
          .maybeSingle();
        refCode = fallback.data;
      } else {
        refCode = data;
      }

      if (refCode) {
        if (email && refCode.owner_email === email) {
          return NextResponse.json(
            { error: "You cannot apply your own referral code." },
            { status: 400 }
          );
        }
        if (refCode.max_uses !== null && refCode.max_uses !== undefined) {
          const { count } = await adminSupabase
            .from("referral_usages")
            .select("id", { count: "exact", head: true })
            .eq("referral_code", code);
          if ((count ?? 0) >= Number(refCode.max_uses)) {
            return NextResponse.json(
              { error: "This coupon code has expired (usage limit reached)." },
              { status: 400 }
            );
          }
        }
        isValid = true;
        if (refCode.discount_inr !== null && refCode.discount_inr !== undefined) {
          customDiscountInr = Number(refCode.discount_inr);
        }
      }
    }

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid referral code. Use a valid friend's referral code." },
        { status: 404 }
      );
    }

    const originalPrice = Number(course.price_inr || 99);
    const discountedPrice = calculateDiscountedPrice(originalPrice, customDiscountInr);
    const discountLabel =
      customDiscountInr !== null ? `₹${customDiscountInr} Off` : "10% Off";
    const previewReferralCode = await previewReferralCodeForUser(
      adminSupabase,
      fullName || email.split("@")[0] || "PCL",
      email
    );

    return NextResponse.json({
      valid: true,
      appliedCode: code,
      originalPrice,
      discountedPrice,
      discountLabel,
      discountPercent: 10,
      previewReferralCode,
    });
  } catch (error: unknown) {
    console.error("Error validating referral code:", error);
    return NextResponse.json({ error: "Could not validate referral code." }, { status: 500 });
  }
}
