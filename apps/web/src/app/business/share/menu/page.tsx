import { formatDuration, formatINR } from "@app/core";
import Link from "next/link";
import QRCode from "qrcode";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { absoluteUrl } from "@/lib/seo";
import { PrintButton } from "../print-button";

export const metadata = { title: "Printable service menu" };

export default async function MenuPage() {
  const { business: b, supabase } = await requireBusiness("manage");
  const [{ data: cats }, { data: svcs }] = await Promise.all([
    supabase.from("service_categories").select("id, name, sort_order").eq("business_id", b.id).order("sort_order"),
    supabase.from("services").select("id, category_id, name, description, duration_min, price").eq("business_id", b.id).eq("is_active", true).eq("online_booking", true).order("created_at"),
  ]);
  const services = svcs ?? [];
  const groups = [
    ...(cats ?? []).map((c) => ({ name: c.name as string, items: services.filter((s) => s.category_id === c.id) })),
    { name: "Other services", items: services.filter((s) => !s.category_id || !(cats ?? []).some((c) => c.id === s.category_id)) },
  ].filter((g) => g.items.length);
  const url = absoluteUrl(`/s/${b.slug}`);
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Service menu" description="A clean price list to print for your front desk or hand to clients. It uses your active, online-bookable services." />
      <div className="flex flex-wrap items-center gap-3">
        <PrintButton label="Print menu" />
        <Link href="/business/share" className="text-sm font-semibold text-brand-700 hover:underline">
          Back to Share
        </Link>
      </div>
      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500">Add services first, then come back to print your menu.</p>
      ) : (
        <div className="print-area rounded-2xl border border-neutral-200 bg-white p-8 text-neutral-900">
          <div className="flex items-start justify-between gap-6 border-b border-neutral-200 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Service menu</p>
              <h2 className="mt-1 text-3xl font-extrabold leading-tight">{b.name}</h2>
              <p className="mt-1 text-sm text-neutral-600">{[b.address, b.area, b.city].filter(Boolean).join(", ")}</p>
              {b.phone && <p className="text-sm text-neutral-600">{b.phone}</p>}
            </div>
            <div className="w-24 shrink-0 text-center">
              <div className="aspect-square w-full" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="mt-1 text-[10px] font-semibold text-neutral-500">Scan to book</p>
            </div>
          </div>
          <div className="mt-5 space-y-6">
            {groups.map((g) => (
              <section key={g.name} className="break-inside-avoid">
                <h3 className="text-sm font-bold uppercase tracking-wider text-brand-700">{g.name}</h3>
                <ul className="mt-2 divide-y divide-neutral-100">
                  {g.items.map((s) => (
                    <li key={s.id} className="flex items-baseline justify-between gap-4 py-2">
                      <span className="min-w-0">
                        <span className="font-medium">{s.name}</span>
                        <span className="ml-2 text-xs text-neutral-500">{formatDuration(s.duration_min)}</span>
                        {s.description && <span className="block text-xs text-neutral-500">{s.description}</span>}
                      </span>
                      <span className="shrink-0 font-semibold">{formatINR(Number(s.price))}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-neutral-400">Book online at {url} · Powered by Glamora</p>
        </div>
      )}
    </div>
  );
}
