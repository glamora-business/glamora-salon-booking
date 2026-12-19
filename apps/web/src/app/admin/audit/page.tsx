import { formatDate } from "@app/core";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  await requirePlatformAdmin("audit");
  const db = createServiceClient();
  const { data } = await db.from("admin_audit_log").select("id, action, target_table, target_id, details, created_at, admin:profiles(full_name, email)").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as unknown as { id: string; action: string; target_table: string; target_id: string | null; details: Record<string, unknown> | null; created_at: string; admin: { full_name: string | null; email: string | null } | null }[];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Audit log" description="Every change an admin made. Latest 200." />
      {rows.length === 0 ? <EmptyState title="Nothing yet" description="Admin actions show up here." /> : (
        <Card className="divide-y divide-neutral-100">
          {rows.map((r) => (
            <div key={r.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p><span className="font-medium">{r.action.replaceAll("_", " ")}</span> <span className="text-neutral-500">· {r.target_table}{r.target_id ? ` ${r.target_id.slice(0, 8)}` : ""}</span></p>
                <span className="text-xs text-neutral-500">{formatDate(r.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
              </div>
              <p className="text-xs text-neutral-500">by {r.admin?.full_name || r.admin?.email || "unknown admin"}{r.details ? ` · ${JSON.stringify(r.details)}` : ""}</p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
