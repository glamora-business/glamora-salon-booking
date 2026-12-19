import { formatDate } from "@app/core";
import { Badge, Button, Card, EmptyState, Input, PageHeader } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { setUserDisabled } from "../actions";

export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { role } = await requirePlatformAdmin("users");
  const { q = "" } = await searchParams;
  const db = createServiceClient();
  let query = db.from("profiles").select("id, full_name, email, phone, platform_role, created_at").order("created_at", { ascending: false }).limit(50);
  const term = q.replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data } = await query;
  const rows = (data ?? []) as { id: string; full_name: string | null; email: string | null; phone: string | null; platform_role: string | null; created_at: string }[];

  // Who is currently disabled (banned in Supabase Auth).
  const banned = new Set<string>();
  if (rows.length) {
    const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
    const ids = new Set(rows.map((r) => r.id));
    for (const u of list?.users ?? []) if (ids.has(u.id) && u.banned_until && new Date(u.banned_until) > new Date()) banned.add(u.id);
  }
  const { data: owners } = rows.length ? await db.from("businesses").select("owner_id").in("owner_id", rows.map((r) => r.id)) : { data: [] };
  const ownerIds = new Set((owners ?? []).map((o: { owner_id: string }) => o.owner_id));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Users" description="Latest 50 matching accounts." />
      <form className="mb-4 flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Search name, email or phone" className="min-w-0 flex-1" />
        <Button variant="outline">Search</Button>
      </form>
      {rows.length === 0 ? (
        <EmptyState title="No users match" />
      ) : (
        <Card className="divide-y divide-neutral-100">
          {rows.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{u.full_name || "No name"}</p>
                <p className="truncate text-xs text-neutral-500">{u.email ?? "—"} · {u.phone ?? "—"} · joined {formatDate(u.created_at, { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              <div className="flex items-center gap-2">
                {u.platform_role && <Badge tone="brand">{u.platform_role}</Badge>}
                {ownerIds.has(u.id) && <Badge>Salon owner</Badge>}
                {banned.has(u.id) && <Badge tone="red">Disabled</Badge>}
                {!u.platform_role && (
                  <form action={setUserDisabled}>
                    <input type="hidden" name="user_id" value={u.id} />
                    <input type="hidden" name="disabled" value={String(!banned.has(u.id))} />
                    <Button variant={banned.has(u.id) ? "outline" : "ghost"} size="sm">{banned.has(u.id) ? "Enable" : "Disable"}</Button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
      <p className="mt-3 text-xs text-neutral-500">Signed in as {role.replace("_", " ")}. Disabled people cannot log in. Admin accounts cannot be disabled here.</p>
    </div>
  );
}
