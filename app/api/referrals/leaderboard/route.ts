import { NextResponse } from "next/server";
import { createPublicAdminClient } from "@/lib/supabase/server";

export const revalidate = 30;

export async function GET() {
  try {
    const supabase = createPublicAdminClient();
    const { data, error } = await supabase
      .from("referral_codes")
      .select("owner_name, referrals_count")
      .gt("referrals_count", 0)
      .not("owner_email", "like", "%@procareerlabs.internal")
      .order("referrals_count", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(15);

    if (error) {
      return NextResponse.json({ entries: [] });
    }

    const entries = (data ?? []).map(
      (row: { owner_name: string; referrals_count: number }, idx: number) => ({
        slNo: idx + 1,
        name: row.owner_name,
        referrals: row.referrals_count,
      })
    );

    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json({ entries: [] });
  }
}
