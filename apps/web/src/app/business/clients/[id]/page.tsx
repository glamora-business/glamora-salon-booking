import { APPOINTMENT_STATUS_LABEL, formatDateTime, formatINR, type Client } from "@app/core";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { ClientForm } from "../client-form";

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { business, supabase } = await requireBusiness();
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
    <div className="max-w-5xl">
      <Link href="/business/clients" className="text-sm text-neutral-500">
        ← Clients
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{client.full_name}</h1>
      {client.profile_id && <Badge tone="brand" className="mt-1">Books online</Badge>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total spent", formatINR(spent)],
          ["Visits", String(completed.length)],
          ["No-shows", String(noShows)],
        ].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="text-sm text-neutral-500">{k}</p>
            <p className="mt-1 text-2xl font-bold">{v}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="mb-3 font-semibold">Appointment history</h2>
          <Card className="divide-y divide-neutral-200">
            {rows.length === 0 && <p className="p-4 text-sm text-neutral-500">No appointments yet.</p>}
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-4 p-4 text-sm">
                <div className="flex-1">
                  <p className="font-medium">{r.service?.name}</p>
                  <p className="text-neutral-500">
                    {formatDateTime(r.starts_at)} · {r.staff?.name}
                  </p>
                </div>
                <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "brand"}>
                  {APPOINTMENT_STATUS_LABEL[r.status]}
                </Badge>
                <p className="w-20 text-right font-medium">{formatINR(r.price)}</p>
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
