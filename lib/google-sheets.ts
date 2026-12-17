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
    const timer = setTimeout(() => controller.abort(), 4500);
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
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
