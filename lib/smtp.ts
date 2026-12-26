import nodemailer from "nodemailer";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SmtpSendResult {
  ok: boolean;
  detail: string;
}

function extractDriveFileId(url: string): string {
  if (!url) return "";
  const m1 = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  return "";
}

async function fetchGifAttachment(gifUrl: string): Promise<Buffer | null> {
  if (!gifUrl) return null;
  const fileId = extractDriveFileId(gifUrl);
  const candidateUrls = fileId
    ? [
        `https://drive.usercontent.google.com/download?id=${fileId}&export=download`,
        `https://drive.google.com/uc?export=download&id=${fileId}`,
      ]
    : [gifUrl];

  for (const downloadUrl of candidateUrls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(downloadUrl, { signal: controller.signal, redirect: "follow" });
      clearTimeout(timer);
      if (!res.ok) continue;
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType && !contentType.startsWith("image/") && !contentType.includes("octet-stream")) {
        continue;
      }
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 0) {
        return Buffer.from(arr);
      }
    } catch {
      continue;
    }
  }
  return null;
}

export async function sendWorkshopConfirmationEmailFromTemplate(
  adminSupabase: SupabaseClient,
  params: {
    to: string;
    studentName: string;
    courseTitle: string;
    amountPaid: number | string;
    studentIdCode: string;
    referralCode?: string;
  }
): Promise<SmtpSendResult> {
  const recipient = params.to.trim();
  if (!recipient) {
    return { ok: false, detail: "No recipient email address provided." };
  }

  const smtpUser = (process.env.SMTP_USER || "procareerlab@gmail.com").trim();
  const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "").trim();

  if (!smtpPass) {
    return {
      ok: false,
      detail: "SMTP_PASS is not configured in environment variables.",
    };
  }

  try {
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
    const gifUrl = (emailMap.enrollment_email_gif_url || "").trim();
    const rawSubject =
      emailMap.enrollment_email_subject ||
      "Welcome to {{workshop}}, {{name}}! Your Enrollment & Referral Code";
    const rawBody =
      emailMap.enrollment_email_body ||
      `Hi {{name}},\n\nThank you for enrolling in {{workshop}} (₹{{amount}})!\n\nYour Student ID: {{student_id}}\nYour Personal Referral Code: {{referral_code}}\n\nJoin our private WhatsApp community for live session links, updates, and bonus materials:\n{{whatsapp_link}}\n\nSee you in the live session!\nTeam ProCareerLabs`;

    const interpolate = (tpl: string) =>
      tpl
        .replace(/\{\{name\}\}/g, params.studentName)
        .replace(/\{\{workshop\}\}/g, params.courseTitle)
        .replace(/\{\{amount\}\}/g, String(params.amountPaid))
        .replace(/\{\{student_id\}\}/g, params.studentIdCode || "PCL-PENDING")
        .replace(/\{\{referral_code\}\}/g, params.referralCode || "")
        .replace(/\{\{whatsapp_link\}\}/g, whatsappLink || "Link will be shared shortly.");

    const subject = interpolate(rawSubject);
    const interpolatedBody = interpolate(rawBody);
    const plainBody = interpolatedBody.replace(/\{\{gif\}\}/gi, "");

    let htmlBody = interpolatedBody
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");

    const attachments: Array<{
      filename: string;
      content: Buffer;
      cid: string;
    }> = [];

    if (/\{\{gif\}\}/i.test(htmlBody)) {
      const gifBuf = await fetchGifAttachment(gifUrl);
      if (gifBuf) {
        attachments.push({
          filename: "banner.gif",
          content: gifBuf,
          cid: "promoGif",
        });
        htmlBody = htmlBody.replace(
          /\{\{gif\}\}/gi,
          '<div style="margin:16px 0;"><img src="cid:promoGif" alt="ProCareerLabs" style="max-width:100%;border-radius:12px;" /></div>'
        );
      } else {
        htmlBody = htmlBody.replace(/\{\{gif\}\}/gi, "");
      }
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `ProCareerLabs <${smtpUser}>`,
      to: recipient,
      replyTo: smtpUser,
      subject,
      text: plainBody,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;">${htmlBody}</div>`,
      attachments,
    });

    return { ok: true, detail: `SMTP email sent to ${recipient}.` };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown SMTP error";
    console.error("SMTP send error:", err);
    return { ok: false, detail: `SMTP failed: ${msg}` };
  }
}
