import { formatDate } from "@app/core";
import Link from "next/link";
import { Badge, Card, EmptyState, Input, PageHeader, Select, Button } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata = { title: "Salons" };

const STATUSES = ["trialing", "active", "past_due", "cancelled", "expired"];
const tone = { active: "green", trialing: "brand", past_due: "amber", cancelled: "red", expired: "red" } as const;

export default async function SalonsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requirePlatformAdmin("salons");
  const { q = "", status = "" } = await searchParams;
  const db = createServiceClient();
  let query = db.from("businesses").select("id, name, slug, city, area, subscription_status, trial_ends_at, is_published, is_suspended, created_at").order("created_at", { ascending: false }).limit(100);
  // Strip characters that have meaning in a PostgREST filter before using the search text.
  const term = q.replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  if (term) query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%,slug.ilike.%${term}%`);
  if (STATUSES.includes(status)) query = query.eq("subscription_status", status);
  const { data } = await query;
  const rows = (data ?? []) as { id: string; name: string; slug: string; city: string; area: string | null; subscription_status: keyof typeof tone; trial_ends_at: string; is_published: boolean; is_suspended: boolean; created_at: string }[];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Salons" description={`${rows.length} shown (latest 100 matching)`} />
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder="Search name, city or link" className="min-w-0 flex-1" />
        <Select name="status" defaultValue={status} className="w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Button variant="outline">Filter</Button>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="No salons match" />
      ) : (
        <Card className="divide-y divide-neutral-100">
          {rows.map((b) => (
            <Link key={b.id} href={`/admin/salons/${b.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-neutral-50">
              <div className="min-w-0">
                <p className="truncate font-medium">{b.name}</p>
                <p className="truncate text-xs text-neutral-500">{b.area ? `${b.area}, ` : ""}{b.city} · joined {formatDate(b.created_at, { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              <div className="flex items-center gap-2">
                {b.is_suspended && <Badge tone="red">Suspended</Badge>}
                {!b.is_published && <Badge>Unpublished</Badge>}
                <Badge tone={tone[b.subscription_status] ?? "neutral"}>{b.subscription_status}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
