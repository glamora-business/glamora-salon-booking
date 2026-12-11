import { formatDateTime, formatINR } from "@app/core";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "./print-button";

export const metadata = { title: "Receipt", robots: { index: false } };

type Invoice = {
  invoice_no: string;
  issued_at: string;
  is_tax_invoice: boolean;
  supplier_name: string;
  supplier_gstin: string | null;
  supplier_address: string | null;
  customer_name: string;
  customer_phone: string | null;
  description: string;
  gross: number;
  discount: number;
  taxable: number;
  tax_rate: number;
  cgst: number;
  sgst: number;
  total: number;
};

export default async function ReceiptPage({ params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(appointmentId)) notFound();
  await requireUser(`/receipt/${appointmentId}`);
  const supabase = await createClient();

  // Creates the invoice if it does not exist yet; fails for anyone who is not the customer or the salon owner.
  const issued = await supabase.rpc("issue_invoice", { p_appointment_id: appointmentId });
  if (issued.error) notFound();
  const { data } = await supabase.from("invoices").select("*").eq("id", issued.data).single();
  if (!data) notFound();
  const inv = data as unknown as Invoice;
  const n = (v: number) => formatINR(Number(v));

  return (
    <div className="min-h-screen bg-neutral-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-2xl justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="mx-auto max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold">{inv.is_tax_invoice ? "Tax invoice" : "Receipt"}</h1>
            <p className="mt-1 font-mono text-sm text-neutral-600">{inv.invoice_no}</p>
          </div>
          <p className="text-sm text-neutral-600">Date: {formatDateTime(inv.issued_at)}</p>
        </header>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Sold by</p>
            <p className="mt-1 font-semibold">{inv.supplier_name}</p>
            {inv.supplier_address && <p className="text-sm text-neutral-600">{inv.supplier_address}</p>}
            {inv.supplier_gstin && <p className="mt-1 text-sm">GSTIN: <span className="font-mono">{inv.supplier_gstin}</span></p>}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Billed to</p>
            <p className="mt-1 font-semibold">{inv.customer_name}</p>
            {inv.customer_phone && <p className="text-sm text-neutral-600">{inv.customer_phone}</p>}
          </div>
        </section>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-neutral-500">
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-100">
              <td className="py-3">{inv.description}</td>
              <td className="py-3 text-right">{n(inv.gross)}</td>
            </tr>
            {Number(inv.discount) > 0 && (
              <tr className="border-b border-neutral-100 text-emerald-700">
                <td className="py-3">Promo discount</td>
                <td className="py-3 text-right">-{n(inv.discount)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            {inv.is_tax_invoice && (
              <>
                <tr>
                  <td className="pt-4 text-neutral-600">Taxable value</td>
                  <td className="pt-4 text-right">{n(inv.taxable)}</td>
                </tr>
                <tr>
                  <td className="pt-1 text-neutral-600">CGST @ {Number(inv.tax_rate) / 2}%</td>
                  <td className="pt-1 text-right">{n(inv.cgst)}</td>
                </tr>
                <tr>
                  <td className="pt-1 text-neutral-600">SGST @ {Number(inv.tax_rate) / 2}%</td>
                  <td className="pt-1 text-right">{n(inv.sgst)}</td>
                </tr>
              </>
            )}
            <tr className="text-base font-bold">
              <td className="pt-4">Total {inv.is_tax_invoice ? "(incl. GST)" : ""}</td>
              <td className="pt-4 text-right">{n(inv.total)}</td>
            </tr>
          </tfoot>
        </table>

        <p className="mt-10 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
          {inv.is_tax_invoice
            ? "Prices include GST. This is a computer-generated invoice and does not need a signature."
            : "This salon has not added a GSTIN, so no tax is shown. This is a computer-generated receipt."}
        </p>
      </article>
    </div>
  );
}
