import { formatINR } from "@app/core";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import Link from "next/link";
import { buttonClass, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { loadStaffPay, parseMonth, shiftMonth } from "./data";

export const metadata = { title: "Staff pay" };

const monthLabel = (m: string) => new Date(`${m}-15T12:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function StaffPayPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { business, supabase } = await requireBusiness("manage", "staff-pay");
  const month = parseMonth((await searchParams).month);
  const rows = await loadStaffPay(supabase, business.id, month);
  const isCurrent = shiftMonth(month, 1) > parseMonth(undefined);
  const total = rows.reduce((s, r) => s + r.net, 0);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Staff pay"
        description="Commission earned on completed services, minus advances. Set each person's commission % in Team."
        actions={
          <Link href={`/business/staff-pay/export?month=${month}`} className={buttonClass("outline", "sm")}>
            <Download className="h-4 w-4" /> Download CSV
          </Link>
        }
      />
      <div className="mb-4 flex items-center gap-2">
        <Link href={`/business/staff-pay?month=${shiftMonth(month, -1)}`} aria-label="Previous month" className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-neutral-300 hover:bg-neutral-100">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <p className="min-w-40 text-center text-sm font-semibold">{monthLabel(month)}</p>
        {isCurrent ? (
          <span className="grid h-10 w-10 place-items-center rounded-full text-neutral-300 ring-1 ring-neutral-200"><ChevronRight className="h-4 w-4" /></span>
        ) : (
          <Link href={`/business/staff-pay?month=${shiftMonth(month, 1)}`} aria-label="Next month" className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-neutral-300 hover:bg-neutral-100">
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No team members yet" description="Add your team first, then their commission shows here." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="p-3 font-semibold">Team member</th>
                <th className="p-3 text-right font-semibold">Services</th>
                <th className="p-3 text-right font-semibold">Sales</th>
                <th className="p-3 text-right font-semibold">Commission</th>
                <th className="p-3 text-right font-semibold">Advances</th>
                <th className="p-3 text-right font-semibold">To pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => (
                <tr key={r.staffId}>
                  <td className="p-3 font-medium">{r.name}</td>
                  <td className="p-3 text-right">{r.services}</td>
                  <td className="p-3 text-right">{formatINR(r.revenue)}</td>
                  <td className="p-3 text-right">
                    {formatINR(r.commission)} <span className="text-xs text-neutral-500">({r.percent}%)</span>
                  </td>
                  <td className="p-3 text-right">{r.advances ? `− ${formatINR(r.advances)}` : "–"}</td>
                  <td className={`p-3 text-right font-semibold ${r.net < 0 ? "text-red-700" : ""}`}>{formatINR(r.net)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-neutral-200">
              <tr>
                <td className="p-3 font-semibold" colSpan={5}>Total to pay</td>
                <td className="p-3 text-right font-bold">{formatINR(total)}</td>
              </tr>
            </tfoot>
          </table>
        </Card>
      )}
      <p className="mt-3 text-xs text-neutral-500">Sales are the prices of completed visits in the month, after any discount. A negative amount means advances are more than the commission earned.</p>
    </div>
  );
}
