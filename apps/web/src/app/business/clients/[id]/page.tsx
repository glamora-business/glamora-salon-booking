import { APPOINTMENT_STATUS_LABEL, formatDateTime, formatINR, type Client } from "@app/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { ClientForm } from "../client-form";
import { ClientTagBadges } from "../tag-badges";

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { business, supabase } = await requireBusiness("operate");
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).eq("business_id", business.id).maybeSingle<Client>();
  if (!client) notFound();
  const { data: history } = await supabase
    .from("appointments")
    .select("id, starts_at, status, price, paid, service:services(name), staff:staff(name)")
    .eq("client_id", id)
    .order("starts_at", { ascending: false });

  const rows = (history ?? []) as unknown as {
    id: string;
    starts_at: string;
    status: keyof typeof APPOINTMENT_STATUS_LABEL;
    price: number;
    paid: boolean;
    service: { name: string } | null;
    staff: { name: string } | null;
  }[];
  const completed = rows.filter((r) => r.status === "completed");
  const spent = completed.filter((r) => r.paid).reduce((s, r) => s + Number(r.price), 0);
  const noShows = rows.filter((r) => r.status === "no_show").length;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/business/clients" className="-ml-2 inline-block rounded-full px-2 py-2 text-sm text-neutral-500 hover:bg-neutral-100">
        ← Clients
      </Link>
      <h1 className="mt-1 break-words text-2xl font-bold">{client.full_name}</h1>
      {client.profile_id && <Badge tone="brand" className="mt-1">Books online</Badge>}
      <ClientTagBadges tags={client.tags} className="mt-2" />

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
        {[
          ["Total spent", formatINR(spent)],
          ["Visits", String(completed.length)],
          ["No-shows", String(noShows)],
        ].map(([k, v]) => (
          <Card key={k} className="min-w-0 p-3 sm:p-4">
            <p className="truncate text-xs text-neutral-500 sm:text-sm">{k}</p>
            <p className="mt-1 truncate text-lg font-bold sm:text-2xl">{v}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px]">
        <section className="min-w-0">
          <h2 className="mb-3 font-semibold">Appointment history</h2>
          <Card className="divide-y divide-neutral-200">
            {rows.length === 0 && <p className="p-4 text-sm text-neutral-500">No appointments yet.</p>}
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 text-sm">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-medium">{r.service?.name}</p>
                  <p className="text-neutral-500">
                    {formatDateTime(r.starts_at)} · {r.staff?.name}
                  </p>
                </div>
                <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "brand"}>
                  {APPOINTMENT_STATUS_LABEL[r.status]}
                </Badge>
                <p className="ml-auto text-right font-medium sm:w-20">{formatINR(r.price)}</p>
              </div>
            ))}
          </Card>
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Details</h2>
          <Card className="p-5">
            <ClientForm client={client} />
          </Card>
        </section>
      </div>
    </div>
  );
}
