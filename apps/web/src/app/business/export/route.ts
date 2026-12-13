import { NextResponse } from "next/server";
import { requireBusiness } from "@/lib/auth";
import { toCsv } from "@app/core";

export const dynamic = "force-dynamic";

const PAGE = 1000;
const MAX_ROWS = 50000;
const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });

type Row = Record<string, unknown>;
type Page = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;

/** Reads every row in pages (the API returns at most 1000 per request). */
async function fetchAll(page: (from: number, to: number) => Page): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as Row[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/** Owner-only download of the salon's own data. RLS limits every query to their business. */
export async function GET(req: Request) {
  const { business, supabase } = await requireBusiness();
  const type = new URL(req.url).searchParams.get("type");
  const stamp = new Date().toISOString().slice(0, 10);
  const slug = business.slug.replace(/[^a-z0-9-]/gi, "");

  let csv: string;
  try {
    if (type === "clients") {
      const rows = await fetchAll((a, b) => supabase.from("clients").select("full_name,phone,email,notes,created_at").eq("business_id", business.id).order("created_at").range(a, b));
      csv = toCsv(["Name", "Phone", "Email", "Notes", "Added on"], rows.map((r) => [r.full_name, r.phone, r.email, r.notes, ist(String(r.created_at))] as never));
    } else if (type === "appointments") {
      const rows = await fetchAll((a, b) =>
        supabase
          .from("appointments")
          .select("starts_at,status,source,price,paid,payment_method,notes,client:clients(full_name,phone),service:services(name),staff:staff(name)")
          .eq("business_id", business.id)
          .order("starts_at")
          .range(a, b),
      );
      csv = toCsv(
        ["Date and time (IST)", "Client", "Phone", "Service", "Staff", "Status", "Source", "Price (INR)", "Paid", "Payment method", "Notes"],
        rows.map((r) => {
          const c = r.client as { full_name?: string; phone?: string } | null;
          const s = r.service as { name?: string } | null;
          const st = r.staff as { name?: string } | null;
          return [ist(String(r.starts_at)), c?.full_name, c?.phone, s?.name, st?.name, r.status, r.source, r.price, r.paid ? "Yes" : "No", r.payment_method, r.notes] as never;
        }),
      );
    } else {
      return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
    }
  } catch (e) {
    console.error("export failed", (e as Error).message);
    return NextResponse.json({ error: "Could not prepare the export. Please try again." }, { status: 500 });
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-${type}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
