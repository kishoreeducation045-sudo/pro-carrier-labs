export interface SheetEnrollmentRow {
  timestamp?: string;
  event: "Proceed to Pay" | "Payment Verified";
  studentId?: string;
  fullName: string;
  email: string;
  phone: string;
  city?: string;
  workshopTitle: string;
  amountInr: number;
  paymentStatus: string;
  orderId?: string;
  paymentOrUtrId?: string;
  referralCode?: string;
  mailStatus?: string;
}

export async function appendToGoogleSheet(row: SheetEnrollmentRow): Promise<EmailDispatchResult> {
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { ok: false, detail: "GOOGLE_SHEETS_WEBHOOK_URL is not set." };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "append_row",
        ...row,
        timestamp:
          row.timestamp ||
          new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, detail: `Sheet HTTP ${res.status}: ${text.slice(0, 140)}` };
    }
    return { ok: true, detail: "Google Sheet updated." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.warn("Google Sheets sync skipped:", err);
    return { ok: false, detail: `Sheet sync failed: ${msg}` };
  }
}

export interface AppsScriptEmailPayload {
  to: string;
  subject: string;
  body: string;
  gifUrl?: string;
}

export interface EmailDispatchResult {
  ok: boolean;
  detail: string;
}

export async function sendEmailViaAppsScript(
  payload: AppsScriptEmailPayload
): Promise<EmailDispatchResult> {
  const webhookUrl =
    process.env.GOOGLE_APPS_SCRIPT_EMAIL_URL?.trim() ||
    process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { ok: false, detail: "GOOGLE_SHEETS_WEBHOOK_URL is not set in environment variables." };
  }
  if (!payload.to) {
    return { ok: false, detail: "No recipient email address." };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send_email",
        to: payload.to,
        subject: payload.subject,
        body: payload.body,
        gifUrl: payload.gifUrl || "",
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      return { ok: false, detail: `Apps Script HTTP ${res.status}: ${text.slice(0, 160)}` };
    }
    if (/error|exception|not found|unauthorized/i.test(text) && !/"ok"\s*:\s*true|"success"\s*:\s*true/i.test(text)) {
      return { ok: false, detail: `Apps Script error: ${text.slice(0, 160)}` };
    }
    return { ok: true, detail: `Email sent to ${payload.to}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown fetch error";
    console.warn("Apps Script email dispatch skipped:", err);
    return { ok: false, detail: `Apps Script request failed: ${msg}` };
  }
}
