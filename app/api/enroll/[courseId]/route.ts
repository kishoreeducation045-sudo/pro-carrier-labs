import { NextRequest, NextResponse } from "next/server";
import { razorpayInstance } from "@/lib/razorpay";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { appendToGoogleSheet } from "@/lib/google-sheets";
import {
  MASTER_COUPON,
  calculateDiscountedPrice,
  findPaidEnrollmentForWorkshop,
} from "@/lib/referrals";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const supabase = await createClient();
    const adminSupabase = await createAdminClient();

    // Check optional authenticated user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await request.json().catch(() => ({}));
    const { courseId } = await params;

    let effectiveUserId: string;
    let effectiveEmail = "";
    let effectiveName = "";
    let effectivePhone = "";

    if (user) {
      effectiveUserId = user.id;
      effectiveEmail = user.email || "";
      effectiveName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Learner";
      effectivePhone = body.phone || user.user_metadata?.phone || "";
    } else if (body.email) {
      effectiveEmail = String(body.email).trim().toLowerCase();
      effectiveName = String(body.fullName || body.name || effectiveEmail.split("@")[0]).trim();
      effectivePhone = String(body.phone || "").trim();

      // Find or create student in public.users
      const { data: existingUser } = await adminSupabase
        .from("users")
        .select("id, full_name, email")
        .eq("email", effectiveEmail)
        .maybeSingle();

      if (existingUser) {
        effectiveUserId = existingUser.id;
        effectiveName = existingUser.full_name || effectiveName;
      } else {
        const newId = crypto.randomUUID();
        await adminSupabase.from("users").insert({
          id: newId,
          email: effectiveEmail,
          full_name: effectiveName,
          role: "student",
        });
        effectiveUserId = newId;
      }

      // Ensure student profile exists with PCL ID
      const { data: existingProfile } = await adminSupabase
        .from("student_profiles")
        .select("id, student_id")
        .eq("user_id", effectiveUserId)
        .maybeSingle();

      if (!existingProfile) {
        const studentCode = `PCL-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
        await adminSupabase.from("student_profiles").insert({
          user_id: effectiveUserId,
          student_id: studentCode,
          phone: effectivePhone,
          city: body.city || "",
          profile_complete: true,
        });
      }
    } else {
      return NextResponse.json(
        { error: "Please provide your Name, Email, and Phone number to enroll." },
        { status: 400 }
      );
    }

    // Fetch workshop details
    const { data: course, error: courseError } = await adminSupabase
      .from("courses")
      .select("id, title, price_inr, status, slug")
      .eq("id", courseId)
      .single();

    let targetCourse = course;
    if (courseError || !course) {
      // Fallback: check if courseId is slug
      const { data: slugCourse } = await adminSupabase
        .from("courses")
        .select("id, title, price_inr, status, slug")
        .or(`slug.eq.${courseId},id.eq.${courseId}`)
        .single();

      targetCourse = slugCourse;
    }

    if (!targetCourse) {
      return NextResponse.json({ error: "Workshop not found" }, { status: 404 });
    }

    const finalCourseId = targetCourse.id;
    const finalCourseTitle = targetCourse.title || "AI Masterclass";
    const finalCourseSlug = targetCourse.slug || "ai-masterclass";
    const originalPrice = Number(targetCourse.price_inr || 299);

    // Block duplicate paid registration for same email & workshop
    const alreadyPaid = await findPaidEnrollmentForWorkshop(
      adminSupabase,
      effectiveEmail,
      finalCourseId
    );
    if (alreadyPaid) {
      return NextResponse.json(
        { error: "You have already registered for this workshop with this email." },
        { status: 409 }
      );
    }

    // Validate optional referral / coupon code
    let appliedCoupon = "";
    let finalPrice = originalPrice;
    const rawCoupon = String(body.couponCode || "").trim().toUpperCase();

    if (rawCoupon) {
      if (rawCoupon === MASTER_COUPON) {
        appliedCoupon = MASTER_COUPON;
        finalPrice = calculateDiscountedPrice(originalPrice);
      } else {
        let refOwner: {
          code: string;
          owner_email: string;
          discount_inr?: number | null;
          max_uses?: number | null;
        } | null = null;
        const { data, error: refErr } = await adminSupabase
          .from("referral_codes")
          .select("code, owner_email, discount_inr, max_uses")
          .eq("code", rawCoupon)
          .maybeSingle();

        if (refErr && /column|schema cache/i.test(refErr.message || "")) {
          const fallback = await adminSupabase
            .from("referral_codes")
            .select("code, owner_email, discount_inr")
            .eq("code", rawCoupon)
            .maybeSingle();
          refOwner = fallback.data;
        } else {
          refOwner = data;
        }

        if (!refOwner) {
          return NextResponse.json(
            { error: "Invalid referral or coupon code." },
            { status: 400 }
          );
        }
        if (refOwner.owner_email === effectiveEmail) {
          return NextResponse.json(
            { error: "You cannot apply your own referral code." },
            { status: 400 }
          );
        }
        if (refOwner.max_uses !== null && refOwner.max_uses !== undefined) {
          const { count } = await adminSupabase
            .from("referral_usages")
            .select("id", { count: "exact", head: true })
            .eq("referral_code", rawCoupon);
          if ((count ?? 0) >= Number(refOwner.max_uses)) {
            return NextResponse.json(
              { error: "This coupon code has expired (usage limit reached)." },
              { status: 400 }
            );
          }
        }
        appliedCoupon = refOwner.code;
        finalPrice = calculateDiscountedPrice(originalPrice, refOwner.discount_inr);
      }
    }

    // Check if student profile exists for pre-fill
    const { data: profile } = await adminSupabase
      .from("student_profiles")
      .select("phone, student_id")
      .eq("user_id", effectiveUserId)
      .maybeSingle();

    // Create Razorpay order (amount in paise)
    const amountInPaise = Math.round(Number(finalPrice) * 100);

    let order;
    try {
      order = await razorpayInstance.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt: `rcpt_${effectiveUserId.slice(0, 8)}_${Date.now().toString().slice(-6)}`,
        notes: {
          courseId: finalCourseId,
          courseName: finalCourseTitle,
          courseSlug: finalCourseSlug,
          userId: effectiveUserId,
          userEmail: effectiveEmail,
          userName: effectiveName,
          userPhone: effectivePhone || profile?.phone || "",
          appliedCoupon,
          originalPrice: String(originalPrice),
          discountedPrice: String(finalPrice),
        },
      });
    } catch (orderErr) {
      console.warn("Razorpay API order creation warning, using mock order for dev/demo:", orderErr);
      order = {
        id: `order_dev_${Date.now()}`,
        amount: amountInPaise,
        currency: "INR",
      };
    }

    // Sync "Proceed to Pay" lead + amount to Google Sheets if configured
    await appendToGoogleSheet({
      event: "Proceed to Pay",
      studentId: profile?.student_id || "",
      fullName: effectiveName,
      email: effectiveEmail,
      phone: effectivePhone || profile?.phone || "",
      city: String(body.city || "").trim(),
      workshopTitle: finalCourseTitle,
      amountInr: Number(finalPrice),
      paymentStatus: "Initiated",
      orderId: order.id,
      paymentOrUtrId: "",
    });

    return NextResponse.json({
      orderId: order.id,
      amount: amountInPaise,
      currency: "INR",
      keyId: (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_placeholder").trim(),
      courseId: finalCourseId,
      courseName: finalCourseTitle,
      courseSlug: finalCourseSlug,
      appliedCoupon,
      originalPrice,
      discountedPrice: finalPrice,
      userId: effectiveUserId,
      studentId: profile?.student_id,
      prefill: {
        name: effectiveName,
        email: effectiveEmail,
        contact: effectivePhone || profile?.phone || "",
      },
    });
  } catch (error: unknown) {
    console.error("Error initiating enrollment order:", error);
    const msg = error instanceof Error ? error.message : "Failed to initiate checkout order";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
