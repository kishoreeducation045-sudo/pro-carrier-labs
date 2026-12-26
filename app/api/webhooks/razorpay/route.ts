import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { appendToGoogleSheet, sendEmailViaAppsScript } from "@/lib/google-sheets";
import {
  ensureActiveReferralCode,
  recordReferralUsageAndCredit,
} from "@/lib/referrals";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";
    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "";

    if (!webhookSecret || !signature) {
      return NextResponse.json({ error: "Missing webhook signature or secret" }, { status: 400 });
    }

    const expectedSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event: string = payload.event || "";

    if (event !== "payment.captured" && event !== "order.paid") {
      return NextResponse.json({ received: true, ignored: event });
    }

    const payment = payload.payload?.payment?.entity;
    if (!payment?.id) {
      return NextResponse.json({ received: true });
    }

    const adminSupabase = await createAdminClient();

    // Idempotency: skip if /api/payments/verify already recorded this payment
    const { data: existingTx } = await adminSupabase
      .from("transactions")
      .select("id")
      .eq("razorpay_payment_id", payment.id)
      .maybeSingle();

    if (existingTx) {
      return NextResponse.json({ received: true, alreadyProcessed: true });
    }

    const notes = payment.notes || {};
    const courseId = notes.courseId || "";
    const courseName = notes.courseName || "AI Workshop";
    const studentEmail = String(notes.userEmail || payment.email || "").trim().toLowerCase();
    const studentName = String(notes.userName || studentEmail.split("@")[0] || "Learner").trim();
    const studentPhone = String(notes.userPhone || payment.contact || "").trim();
    let targetUserId = notes.userId || "";

    if (targetUserId) {
      const { data: byId } = await adminSupabase
        .from("users")
        .select("id")
        .eq("id", targetUserId)
        .maybeSingle();
      if (!byId) {
        if (studentEmail) {
          const { data: byEmail } = await adminSupabase
            .from("users")
            .select("id")
            .eq("email", studentEmail)
            .maybeSingle();
          if (byEmail) {
            targetUserId = byEmail.id;
          } else {
            await adminSupabase.from("users").insert({
              id: targetUserId,
              email: studentEmail,
              full_name: studentName,
              role: "student",
            });
          }
        }
      }
    } else if (studentEmail) {
      const { data: existingUser } = await adminSupabase
        .from("users")
        .select("id")
        .eq("email", studentEmail)
        .maybeSingle();
      if (existingUser) {
        targetUserId = existingUser.id;
      } else {
        targetUserId = crypto.randomUUID();
        await adminSupabase.from("users").insert({
          id: targetUserId,
          email: studentEmail,
          full_name: studentName,
          role: "student",
        });
      }
    }

    let studentCode = "PCL-MEMBER";
    let studentProfileId: string | undefined;
    if (targetUserId) {
      const { data: profile } = await adminSupabase
        .from("student_profiles")
        .select("id, student_id")
        .eq("user_id", targetUserId)
        .maybeSingle();
      if (profile) {
        studentCode = profile.student_id || studentCode;
        studentProfileId = profile.id;
      }
    }

    const amountPaid = Math.round((payment.amount || 0) / 100);
    const utrId =
      payment.acquirer_data?.utr ||
      payment.acquirer_data?.bank_transaction_id ||
      payment.acquirer_data?.rrn ||
      payment.id;

    if (targetUserId && courseId) {
      const { data: tx } = await adminSupabase
        .from("transactions")
        .insert({
          user_id: targetUserId,
          course_id: courseId,
          student_profile_id: studentProfileId,
          student_id_code: studentCode,
          student_name: studentName,
          student_email: studentEmail,
          student_phone: studentPhone,
          razorpay_order_id: payment.order_id || "",
          razorpay_payment_id: payment.id,
          razorpay_utr_id: String(utrId),
          amount_inr: amountPaid,
          currency: payment.currency || "INR",
          status: "success",
          payment_method: payment.method || "razorpay_webhook",
        })
        .select("id")
        .single();

      await adminSupabase.from("enrollments").upsert(
        {
          user_id: targetUserId,
          course_id: courseId,
          transaction_id: tx?.id,
          student_profile_id: studentProfileId,
          status: "active",
          progress_percent: 0,
          enrolled_at: new Date().toISOString(),
        },
        { onConflict: "user_id,course_id" }
      );
    }

    let generatedReferralCode = "";
    try {
      if (studentEmail) {
        generatedReferralCode = await ensureActiveReferralCode(adminSupabase, {
          email: studentEmail,
          fullName: studentName,
          phone: studentPhone,
        });
      }
      if (notes.appliedCoupon && studentEmail && courseId) {
        await recordReferralUsageAndCredit(adminSupabase, {
          usedCode: String(notes.appliedCoupon),
          buyerEmail: studentEmail,
          buyerName: studentName,
          buyerPhone: studentPhone,
          courseId,
          courseTitle: courseName,
          originalPrice: Number(notes.originalPrice || amountPaid),
          discountedPrice: amountPaid,
          paymentId: payment.id,
        });
      }
      revalidatePath("/");
      revalidatePath("/admin");
      revalidatePath("/admin/leaderboard");
    } catch (refErr) {
      console.warn("Webhook referral warning:", refErr);
    }

    await appendToGoogleSheet({
      event: "Payment Verified",
      studentId: studentCode,
      fullName: studentName,
      email: studentEmail,
      phone: studentPhone,
      workshopTitle: courseName,
      amountInr: amountPaid,
      paymentStatus: "Paid",
      orderId: payment.order_id || "",
      paymentOrUtrId: String(utrId),
      referralCode: generatedReferralCode,
      mailStatus: "Sending...",
    });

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
          .replace(/\{\{workshop\}\}/g, courseName)
          .replace(/\{\{amount\}\}/g, String(amountPaid))
          .replace(/\{\{student_id\}\}/g, studentCode)
          .replace(/\{\{referral_code\}\}/g, generatedReferralCode || "")
          .replace(/\{\{whatsapp_link\}\}/g, whatsappLink || "Link will be shared shortly.");

      await sendEmailViaAppsScript({
        to: studentEmail,
        subject: interpolate(rawSubject),
        body: interpolate(rawBody),
        gifUrl,
      });
    }

    return NextResponse.json({ received: true, processed: payment.id });
  } catch (error: unknown) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
