import { formatDate, formatINR } from "@app/core";
import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const { business, supabase } = await requireBusiness();
  const { data } = await supabase
    .from("invoices")
    .select("id, appointment_id, invoice_no, issued_at, customer_name, description, total, is_tax_invoice")
    .eq("business_id", business.id)
    .order("issued_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as {
    id: string;
    appointment_id: string;
    invoice_no: string;
    issued_at: string;
    customer_name: string;
    description: string;
    total: number;
    is_tax_invoice: boolean;
  }[];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Invoices"
        description={business.gstin ? "GST tax invoices for completed visits. Prices include GST." : "Receipts for completed visits. Add your GSTIN in Settings to issue GST tax invoices."}
      />
      {rows.length === 0 ? (
        <EmptyState title="No invoices yet" description="An invoice is created automatically when a visit is marked as completed." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-neutral-500">
                <th className="px-4 py-3 font-medium">Number</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{r.invoice_no}</td>
                  <td className="px-4 py-3">{formatDate(r.issued_at, { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="px-4 py-3">
                    {r.customer_name}
                    <span className="block text-xs text-neutral-500">{r.description}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{formatINR(Number(r.total))}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/receipt/${r.appointment_id}`} target="_blank" className="font-semibold text-brand-700">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
