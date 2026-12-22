import { addDays, dueBack, dueBackMessage, formatDate, istDateString, whatsappChatUrl, type DueBackClient, type DueBackVisit } from "@app/core";
import { MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { buttonClass, Card, cn, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export const metadata = { title: "Due back" };

const RANGES = [30, 45, 60, 90] as const;

export default async function DueBackPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { business, supabase } = await requireBusiness("operate");
  const sp = await searchParams;
  const days = (RANGES as readonly number[]).includes(Number(sp.days)) ? Number(sp.days) : 60;
  const today = istDateString();

  // marketing_opt_out exists after the win-back migration; fall back to no opt-out column before it.
  let clients: DueBackClient[] = [];
  const withOptOut = await supabase.from("clients").select("id, full_name, phone, marketing_opt_out").eq("business_id", business.id).limit(5000);
  if (withOptOut.error) {
    const plain = await supabase.from("clients").select("id, full_name, phone").eq("business_id", business.id).limit(5000);
    clients = (plain.data ?? []) as DueBackClient[];
  } else {
    clients = (withOptOut.data ?? []) as DueBackClient[];
  }

  const { data: visits } = await supabase
    .from("appointments")
    .select("client_id, starts_at, status")
    .eq("business_id", business.id)
    .in("status", ["completed", "booked", "confirmed"])
    .gte("starts_at", `${addDays(today, -730)}T00:00:00+05:30`)
    .limit(20000);

  const rows = dueBack(clients, (visits ?? []) as DueBackVisit[], today, days);
  const shown = rows.slice(0, 100);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/business/clients" className="-ml-2 inline-block rounded-full px-2 py-2 text-sm text-neutral-500 hover:bg-neutral-100">
        ← Clients
      </Link>
      <PageHeader title="Due back" description="Clients who have not visited for a while and have nothing booked. A personal WhatsApp message works best." />
      <div className="mb-4 flex flex-wrap gap-2">
        {RANGES.map((d) => (
          <Link
            key={d}
            href={`/business/clients/due-back?days=${d}`}
            className={cn("rounded-full border px-3 py-1 text-sm", d === days ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50")}
          >
            {d}+ days
          </Link>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState title="Nobody is due back" description={`No client has been away for ${days} days or more without a booking. Check a shorter range, or come back later.`} />
      ) : (
        <>
          <p className="mb-3 text-sm text-neutral-500">
            {rows.length} client{rows.length === 1 ? "" : "s"}
            {rows.length > shown.length ? `, showing the ${shown.length} away longest` : ""}
          </p>
          <Card className="divide-y divide-neutral-200">
            {shown.map((r) => {
              const wa = whatsappChatUrl(r.client.phone, dueBackMessage(r.client.full_name, business.name));
              return (
                <div key={r.client.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <Link href={`/business/clients/${r.client.id}`} className="truncate font-medium hover:underline">
                      {r.client.full_name}
                    </Link>
                    <p className="text-sm text-neutral-500">
                      Last visit {formatDate(`${r.lastVisit}T00:00:00+05:30`, { day: "numeric", month: "short", year: "numeric" })} · {r.daysAgo} days ago
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener" className={buttonClass("outline", "sm")}>
                        <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
                      </a>
                    )}
                    {r.client.phone && (
                      <a href={`tel:${r.client.phone}`} className={buttonClass("ghost", "sm")} aria-label={`Call ${r.client.full_name}`}>
                        <Phone className="h-4 w-4" aria-hidden /> Call
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>
        </>
      )}
    </div>
  );
}
