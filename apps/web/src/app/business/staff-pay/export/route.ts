import { toCsv } from "@app/core";
import { NextResponse } from "next/server";
import { requireBusiness } from "@/lib/auth";
import { loadStaffPay, parseMonth } from "../data";

/** Owner and manager download of one month's staff pay. Row level security limits every query to their salon. */
export async function GET(req: Request) {
  const { business, supabase } = await requireBusiness("manage", "staff-pay");
  const month = parseMonth(new URL(req.url).searchParams.get("month"));
  const rows = await loadStaffPay(supabase, business.id, month);
  const csv = toCsv(
    ["Team member", "Completed services", "Sales (INR)", "Commission %", "Commission (INR)", "Advances (INR)", "To pay (INR)"],
    rows.map((r) => [r.name, r.services, r.revenue, r.percent, r.commission, r.advances, r.net]),
  );
  const slug = business.slug.replace(/[^a-z0-9-]/gi, "");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-staff-pay-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
