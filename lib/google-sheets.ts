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
}

export async function appendToGoogleSheet(row: SheetEnrollmentRow): Promise<void> {
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    await fetch(webhookUrl, {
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
  } catch (err) {
    console.warn("Google Sheets sync skipped:", err);
  }
}

export interface AppsScriptEmailPayload {
  to: string;
  subject: string;
  body: string;
  gifUrl?: string;
}

export async function sendEmailViaAppsScript(
  payload: AppsScriptEmailPayload
): Promise<void> {
  const webhookUrl =
    process.env.GOOGLE_APPS_SCRIPT_EMAIL_URL?.trim() ||
    process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!webhookUrl || !payload.to) return;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    await fetch(webhookUrl, {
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
  } catch (err) {
    console.warn("Apps Script email dispatch skipped:", err);
  }
}
