import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { razorpayInstance } from "@/lib/razorpay";
import { isAdminEmail } from "@/lib/utils";
import { appendToGoogleSheet, sendEmailViaAppsScript } from "@/lib/google-sheets";
import { sendEnrollmentConfirmationEmail } from "@/lib/resend";
import { ensureActiveReferralCode, recordReferralUsageAndCredit } from "@/lib/referrals";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminSupabase = await createAdminClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await adminSupabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const isAdmin =
      ["admin", "super_admin", "course_admin", "content_manager"].includes(profile?.role) ||
      isAdminEmail(user.email);

    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const paymentId = String(body.paymentId || "").trim();
    const fallbackCoupon = String(body.couponCode || "").trim().toUpperCase();
    const resendIfExists = Boolean(body.resendIfExists);

    if (!paymentId || !paymentId.startsWith("pay_")) {
      return NextResponse.json(
        { error: "Please enter a valid Razorpay Payment ID (starts with pay_)." },
        { status: 400 }
      );
    }

    // Check if already synced
    const { data: existingTx } = await adminSupabase
      .from("transactions")
      .select("id, student_name, student_email, student_id_code, amount_inr, razorpay_utr_id, course_id")
      .eq("razorpay_payment_id", paymentId)
      .maybeSingle();

    if (existingTx && !resendIfExists) {
      return NextResponse.json(
        { error: `Payment ${paymentId} is already recorded in Platform Overview.` },
        { status: 409 }
      );
    }

    if (existingTx && resendIfExists) {
      const targetEmail = String(existingTx.student_email || "").trim().toLowerCase();
      const targetName = String(existingTx.student_name || "Learner").trim();
      const targetCode = String(existingTx.student_id_code || "PCL-MEMBER");
      const targetAmount = Number(existingTx.amount_inr || 90);
      let courseTitle = "AI Workshop";
      let zoomLink = "";
      if (existingTx.course_id) {
        const { data: c } = await adminSupabase
          .from("courses")
          .select("title, zoom_link")
          .eq("id", existingTx.course_id)
          .maybeSingle();
        if (c) {
          courseTitle = c.title || courseTitle;
          zoomLink = c.zoom_link || "";
        }
      }
      const refCode = targetEmail
        ? await ensureActiveReferralCode(adminSupabase, { email: targetEmail, fullName: targetName })
        : "";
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
          .replace(/\{\{name\}\}/g, targetName)
          .replace(/\{\{workshop\}\}/g, courseTitle)
          .replace(/\{\{amount\}\}/g, String(targetAmount))
          .replace(/\{\{student_id\}\}/g, targetCode)
          .replace(/\{\{referral_code\}\}/g, refCode || "")
          .replace(/\{\{whatsapp_link\}\}/g, whatsappLink || "Link will be shared shortly.");

      const [sheetRes, appsRes] = await Promise.all([
        appendToGoogleSheet({
          event: "Payment Verified",
          studentId: targetCode,
          fullName: targetName,
          email: targetEmail,
          phone: "",
          workshopTitle: courseTitle,
          amountInr: targetAmount,
          paymentStatus: "Paid",
          orderId: "",
          paymentOrUtrId: String(existingTx.razorpay_utr_id || paymentId),
          referralCode: refCode,
          mailStatus: "Sending...",
        }),
        sendEmailViaAppsScript({
          to: targetEmail,
          subject: interpolate(rawSubject),
          body: interpolate(rawBody),
          gifUrl,
        }),
      ]);

      await sendEnrollmentConfirmationEmail({
        to: targetEmail,
        name: targetName,
        courseTitle,
        amount: targetAmount,
        utrId: String(existingTx.razorpay_utr_id || paymentId),
        studentId: targetCode,
        zoomLink,
      });

      return NextResponse.json({
        success: appsRes.ok && sheetRes.ok,
        message: `${sheetRes.detail} ${appsRes.ok ? `Confirmation email re-sent to ${targetEmail} (Referral code: ${refCode || "N/A"}).` : `Email failed: ${appsRes.detail}`}`,
      });
    }

    // Fetch payment + order from Razorpay
    const payment = (await razorpayInstance.payments.fetch(paymentId)) as {
      id: string;
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
      method?: string;
      email?: string;
      contact?: string;
      notes?: Record<string, string>;
      acquirer_data?: { utr?: string; bank_transaction_id?: string; rrn?: string };
    };

    if (!payment?.id || (payment.status !== "captured" && payment.status !== "authorized")) {
      return NextResponse.json(
        { error: `Payment ${paymentId} is not captured (status: ${payment?.status || "unknown"}).` },
        { status: 400 }
      );
    }

    let orderNotes: Record<string, string> = {};
    if (payment.order_id) {
      try {
        const order = (await razorpayInstance.orders.fetch(payment.order_id)) as {
          notes?: Record<string, string>;
        };
        orderNotes = order?.notes || {};
      } catch {}
    }

    const notes = { ...orderNotes, ...(payment.notes || {}) };
    let courseId = notes.courseId || "";
    let courseTitle = notes.courseName || "";
    let zoomLink = "";

    if (!courseId) {
      const { data: firstCourse } = await adminSupabase
        .from("courses")
        .select("id, title, zoom_link")
        .eq("status", "published")
        .order("order_index", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (firstCourse) {
        courseId = firstCourse.id;
        courseTitle = firstCourse.title;
        zoomLink = firstCourse.zoom_link || "";
      }
    } else {
      const { data: courseRow } = await adminSupabase
        .from("courses")
        .select("id, title, zoom_link")
        .eq("id", courseId)
        .maybeSingle();
      if (courseRow) {
        courseTitle = courseRow.title || courseTitle;
        zoomLink = courseRow.zoom_link || "";
      }
    }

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
      const { data: byEmail } = await adminSupabase
        .from("users")
        .select("id")
        .eq("email", studentEmail)
        .maybeSingle();
      if (byEmail) {
        targetUserId = byEmail.id;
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

    let studentProfileId: string | undefined;
    let studentCode = `PCL-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    if (targetUserId) {
      const { data: existingProfile } = await adminSupabase
        .from("student_profiles")
        .select("id, student_id")
        .eq("user_id", targetUserId)
        .maybeSingle();

      if (existingProfile) {
        studentProfileId = existingProfile.id;
        studentCode = existingProfile.student_id || studentCode;
      } else {
        const { data: createdProfile } = await adminSupabase
          .from("student_profiles")
          .insert({
            user_id: targetUserId,
            student_id: studentCode,
            phone: studentPhone,
            profile_complete: true,
          })
          .select("id, student_id")
          .single();
        if (createdProfile) {
          studentProfileId = createdProfile.id;
          studentCode = createdProfile.student_id;
        }
      }
    }

    const amountPaid = Math.round((payment.amount || 0) / 100);
    const utrId =
      payment.acquirer_data?.utr ||
      payment.acquirer_data?.bank_transaction_id ||
      payment.acquirer_data?.rrn ||
      payment.id;

    const { data: tx, error: txError } = await adminSupabase
      .from("transactions")
      .insert({
        user_id: targetUserId || null,
        course_id: courseId || null,
        student_profile_id: studentProfileId,
        student_id_code: studentCode,
        student_name: studentName,
        student_email: studentEmail || `${payment.id}@guest.procareerlabs.com`,
        student_phone: studentPhone,
        razorpay_order_id: payment.order_id || "",
        razorpay_payment_id: payment.id,
        razorpay_utr_id: String(utrId),
        amount_inr: amountPaid,
        currency: payment.currency || "INR",
        status: "success",
        payment_method: payment.method || "upi",
      })
      .select("id")
      .single();

    if (txError) {
      return NextResponse.json(
        { error: `Failed to save transaction: ${txError.message}` },
        { status: 500 }
      );
    }

    if (targetUserId && courseId) {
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

    const appliedCoupon = String(notes.appliedCoupon || fallbackCoupon || "").trim().toUpperCase();
    let generatedReferralCode = "";
    if (studentEmail) {
      generatedReferralCode = await ensureActiveReferralCode(adminSupabase, {
        email: studentEmail,
        fullName: studentName,
        phone: studentPhone,
      });
    }
    if (appliedCoupon && studentEmail && courseId) {
      await recordReferralUsageAndCredit(adminSupabase, {
        usedCode: appliedCoupon,
        buyerEmail: studentEmail,
        buyerName: studentName,
        buyerPhone: studentPhone,
        courseId,
        courseTitle: courseTitle || "AI Workshop",
        originalPrice: Number(notes.originalPrice || amountPaid),
        discountedPrice: amountPaid,
        paymentId: payment.id,
      });
    }

    await appendToGoogleSheet({
      event: "Payment Verified",
      studentId: studentCode,
      fullName: studentName,
      email: studentEmail,
      phone: studentPhone,
      workshopTitle: courseTitle || "AI Workshop",
      amountInr: amountPaid,
      paymentStatus: "Paid",
      orderId: payment.order_id || "",
      paymentOrUtrId: String(utrId),
      referralCode: generatedReferralCode,
      mailStatus: "Sending...",
    });

    let emailNote = "No student email found on payment.";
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
          .replace(/\{\{workshop\}\}/g, courseTitle || "AI Workshop")
          .replace(/\{\{amount\}\}/g, String(amountPaid))
          .replace(/\{\{student_id\}\}/g, studentCode)
          .replace(/\{\{referral_code\}\}/g, generatedReferralCode || "")
          .replace(/\{\{whatsapp_link\}\}/g, whatsappLink || "Link will be shared shortly.");

      const appsRes = await sendEmailViaAppsScript({
        to: studentEmail,
        subject: interpolate(rawSubject),
        body: interpolate(rawBody),
        gifUrl,
      });
      emailNote = appsRes.ok ? `Email sent to ${studentEmail}.` : `Email warning: ${appsRes.detail}`;

      await sendEnrollmentConfirmationEmail({
        to: studentEmail,
        name: studentName,
        courseTitle: courseTitle || "AI Workshop",
        amount: amountPaid,
        utrId: String(utrId),
        studentId: studentCode,
        zoomLink,
      });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/leaderboard");

    return NextResponse.json({
      success: true,
      message: `Synced ₹${amountPaid} payment for ${studentEmail || paymentId} & updated Leaderboard. ${emailNote}`,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to reconcile payment";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
