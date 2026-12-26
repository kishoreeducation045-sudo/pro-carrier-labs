import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { verifyRazorpaySignature, fetchRazorpayPaymentDetails } from "@/lib/razorpay";
import { sendEnrollmentConfirmationEmail } from "@/lib/resend";
import { appendToGoogleSheet, sendEmailViaAppsScript } from "@/lib/google-sheets";
import {
  ensureActiveReferralCode,
  recordReferralUsageAndCredit,
} from "@/lib/referrals";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminSupabase = await createAdminClient();

    // Check optional authenticated user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      course_id,
      phone,
      address,
      city,
      state,
      pincode,
      userId,
      email,
      fullName,
      appliedCoupon,
      originalPrice,
    } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !course_id) {
      return NextResponse.json({ error: "Missing payment parameters" }, { status: 400 });
    }

    // Determine target user ID & guarantee public.users row exists (prevents FK failures on transactions/enrollments)
    const cleanInputEmail = String(email || user?.email || "").trim().toLowerCase();
    const fallbackName = String(fullName || user?.user_metadata?.full_name || cleanInputEmail.split("@")[0] || "Workshop Attendee").trim();
    let targetUserId = user?.id || userId || "";

    if (targetUserId) {
      const { data: byId } = await adminSupabase
        .from("users")
        .select("id")
        .eq("id", targetUserId)
        .maybeSingle();

      if (!byId) {
        if (cleanInputEmail) {
          const { data: byEmail } = await adminSupabase
            .from("users")
            .select("id")
            .eq("email", cleanInputEmail)
            .maybeSingle();
          if (byEmail) {
            targetUserId = byEmail.id;
          } else {
            await adminSupabase.from("users").insert({
              id: targetUserId,
              email: cleanInputEmail,
              full_name: fallbackName,
              role: "student",
            });
          }
        } else {
          await adminSupabase.from("users").insert({
            id: targetUserId,
            email: `${razorpay_payment_id}@guest.procareerlabs.com`,
            full_name: fallbackName,
            role: "student",
          });
        }
      }
    } else if (cleanInputEmail) {
      const { data: u } = await adminSupabase
        .from("users")
        .select("id")
        .eq("email", cleanInputEmail)
        .maybeSingle();
      if (u) {
        targetUserId = u.id;
      } else {
        targetUserId = crypto.randomUUID();
        await adminSupabase.from("users").insert({
          id: targetUserId,
          email: cleanInputEmail,
          full_name: fallbackName,
          role: "student",
        });
      }
    } else {
      targetUserId = crypto.randomUUID();
      await adminSupabase.from("users").insert({
        id: targetUserId,
        email: `${razorpay_payment_id}@guest.procareerlabs.com`,
        full_name: fallbackName,
        role: "student",
      });
    }

    // 1. Verify Razorpay cryptographic HMAC signature
    const isValid = verifyRazorpaySignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      return NextResponse.json({ error: "Invalid payment signature verification failed" }, { status: 400 });
    }

    // 2. Fetch payment details & Acquirer UTR ID from Razorpay API
    const paymentDetails = await fetchRazorpayPaymentDetails(razorpay_payment_id);

    // 3. Fetch or update student profile
    let { data: studentProfile } = await adminSupabase
      .from("student_profiles")
      .select("*")
      .eq("user_id", targetUserId)
      .maybeSingle();

    if (!studentProfile) {
      // Create new student profile
      const newStudentCode = `PCL-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      const { data: newProfile } = await adminSupabase
        .from("student_profiles")
        .insert({
          user_id: targetUserId,
          student_id: newStudentCode,
          phone: phone || paymentDetails.contact || "",
          address: address || "",
          city: city || "",
          state: state || "",
          pincode: pincode || "",
          profile_complete: true,
        })
        .select()
        .single();
      studentProfile = newProfile;
    } else {
      // Update phone or address if provided
      if (phone || address || city) {
        const { data: updated } = await adminSupabase
          .from("student_profiles")
          .update({
            phone: phone || studentProfile.phone || paymentDetails.contact,
            address: address || studentProfile.address,
            city: city || studentProfile.city,
            state: state || studentProfile.state,
            pincode: pincode || studentProfile.pincode,
            profile_complete: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", studentProfile.id)
          .select()
          .single();
        if (updated) studentProfile = updated;
      }
    }

    // Fetch user full name & workshop details
    const { data: userData } = await adminSupabase
      .from("users")
      .select("full_name, email")
      .eq("id", targetUserId)
      .maybeSingle();

    const studentName = userData?.full_name || fullName || user?.user_metadata?.full_name || "Workshop Attendee";
    const studentEmail = userData?.email || email || paymentDetails.email || "";

    const { data: course } = await adminSupabase
      .from("courses")
      .select("id, title, price_inr, zoom_link, slug")
      .eq("id", course_id)
      .single();

    const courseTitle = course?.title || "AI Masterclass";
    const courseSlug = course?.slug || "ai-masterclass";
    const amountPaid = paymentDetails.amount || course?.price_inr || 299;

    // 4. Save transaction record with Razorpay UTR ID and full student info
    const { data: transaction, error: txError } = await adminSupabase
      .from("transactions")
      .insert({
        user_id: targetUserId,
        course_id: course_id,
        student_profile_id: studentProfile?.id,
        student_id_code: studentProfile?.student_id,
        student_name: studentName,
        student_email: studentEmail,
        student_phone: phone || studentProfile?.phone || paymentDetails.contact || "",
        student_address: address || studentProfile?.address || "",
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        razorpay_utr_id: paymentDetails.utrId,
        amount_inr: amountPaid,
        currency: paymentDetails.currency || "INR",
        status: "success",
        payment_method: paymentDetails.method || "card_upi",
      })
      .select()
      .single();

    if (txError) {
      console.error("Error creating transaction record:", txError);
      return NextResponse.json(
        { error: `Could not record payment transaction: ${txError.message}` },
        { status: 500 }
      );
    }

    // 5. Create or activate enrollment record
    const { data: enrollment, error: enrollError } = await adminSupabase
      .from("enrollments")
      .upsert(
        {
          user_id: targetUserId,
          course_id: course_id,
          transaction_id: transaction?.id,
          student_profile_id: studentProfile?.id,
          status: "active",
          progress_percent: 0,
          enrolled_at: new Date().toISOString(),
        },
        { onConflict: "user_id,course_id" }
      )
      .select()
      .single();

    if (enrollError) {
      console.error("Error creating enrollment record:", enrollError);
    }

    // 5b. Activate buyer's own referral code (only after payment succeeds!) & credit referrer
    let generatedReferralCode = "";
    try {
      if (studentEmail) {
        generatedReferralCode = await ensureActiveReferralCode(adminSupabase, {
          email: studentEmail,
          fullName: studentName,
          phone: phone || studentProfile?.phone || paymentDetails.contact || "",
        });
      }
      if (appliedCoupon && studentEmail) {
        await recordReferralUsageAndCredit(adminSupabase, {
          usedCode: String(appliedCoupon),
          buyerEmail: studentEmail,
          buyerName: studentName,
          buyerPhone: phone || studentProfile?.phone || paymentDetails.contact || "",
          courseId: course_id,
          courseTitle,
          originalPrice: Number(originalPrice || course?.price_inr || amountPaid),
          discountedPrice: Number(amountPaid),
          paymentId: razorpay_payment_id,
        });
      }
      revalidatePath("/");
      revalidatePath("/admin");
      revalidatePath("/admin/leaderboard");
    } catch (refErr) {
      console.warn("Referral activation/credit warning:", refErr);
    }

    // 6. Sync verified payment to Google Sheets if configured
    await appendToGoogleSheet({
      event: "Payment Verified",
      studentId: studentProfile?.student_id || "",
      fullName: studentName,
      email: studentEmail,
      phone: phone || studentProfile?.phone || paymentDetails.contact || "",
      city: city || studentProfile?.city || "",
      workshopTitle: courseTitle,
      amountInr: Number(amountPaid),
      paymentStatus: "Paid",
      orderId: razorpay_order_id,
      paymentOrUtrId: paymentDetails.utrId || razorpay_payment_id,
      referralCode: generatedReferralCode,
      mailStatus: "Sending...",
    });

    // 7. Send confirmation email with student ID, draft context & WhatsApp link
    try {
      if (studentEmail) {
        const { data: emailSettings } = await adminSupabase
          .from("site_settings")
          .select("key, value")
          .in("key", [
            "enrollment_whatsapp_link",
            "enrollment_email_gif_url",
            "enrollment_email_subject",
            "enrollment_email_body",
          ]);

        const emailMap = Object.fromEntries(
          (emailSettings ?? []).map((s: { key: string; value: string }) => [s.key, s.value])
        );
        const whatsappLink = emailMap.enrollment_whatsapp_link || "";
        const gifUrl = emailMap.enrollment_email_gif_url || "";
        const rawSubject =
          emailMap.enrollment_email_subject ||
          "Welcome to {{workshop}}, {{name}}! Your WhatsApp Access";
        const rawBody =
          emailMap.enrollment_email_body ||
          `Hi {{name}},\n\nThank you for enrolling in {{workshop}} (₹{{amount}})!\n\nYour Student ID: {{student_id}}\n\nJoin our private WhatsApp community for live session links, updates, and bonus materials:\n{{whatsapp_link}}\n\nSee you in the live session!\nTeam ProCareerLabs`;

        const interpolate = (tpl: string) =>
          tpl
            .replace(/\{\{name\}\}/g, studentName)
            .replace(/\{\{workshop\}\}/g, courseTitle)
            .replace(/\{\{amount\}\}/g, String(amountPaid))
            .replace(/\{\{student_id\}\}/g, studentProfile?.student_id || "PCL-PENDING")
            .replace(/\{\{referral_code\}\}/g, generatedReferralCode || "")
            .replace(/\{\{whatsapp_link\}\}/g, whatsappLink || "Link will be shared shortly.");

        await sendEmailViaAppsScript({
          to: studentEmail,
          subject: interpolate(rawSubject),
          body: interpolate(rawBody),
          gifUrl,
        });

        await sendEnrollmentConfirmationEmail({
          to: studentEmail,
          name: studentName,
          courseTitle,
          amount: amountPaid,
          utrId: paymentDetails.utrId,
          studentId: studentProfile?.student_id || "PCL-PENDING",
          zoomLink: course?.zoom_link,
        });
      }
    } catch (emailErr) {
      console.warn("Could not dispatch confirmation email:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified and enrollment confirmed!",
      enrollmentId: enrollment?.id,
      studentId: studentProfile?.student_id,
      utrId: paymentDetails.utrId,
      referralCode: generatedReferralCode,
      courseId: course_id,
      courseSlug,
    });
  } catch (error: unknown) {
    console.error("Payment verification fatal error:", error);
    const msg = error instanceof Error ? error.message : "Failed to process payment verification";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
