import { History } from "lucide-react";
import Link from "next/link";
import { auditDetails, auditTitle, formatDateTime, type AuditAction } from "@app/core";
import { buttonClass, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export const metadata = { title: "Activity" };

type Row = {
  id: number;
  action: AuditAction;
  table_name: string;
  changes: Record<string, unknown> | null;
  created_at: string;
  actor_label: string;
};

export default async function ActivityPage() {
  const { business, supabase } = await requireBusiness("manage");
  const { data } = await supabase
    .from("audit_log")
    .select("id, action, table_name, changes, created_at, actor_label")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Activity" description="Who changed what in the last 100 actions. Customer bookings and system updates show as Customer or System." />
      {rows.length === 0 ? (
        <EmptyState
          icon={<History />}
          title="Nothing yet"
          description="Changes to appointments, services, clients, offers and team access appear here. Start by adding a service or a booking."
          action={<Link href="/business/calendar" className={buttonClass()}>Open the calendar</Link>}
        />
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-2xl bg-white ring-1 ring-neutral-200">
          {rows.map((r) => {
            const details = auditDetails(r);
            return (
              <li key={r.id} className="p-4">
                <p className="text-sm font-medium text-neutral-900">{auditTitle(r)}</p>
                {details.length > 0 && <p className="mt-0.5 text-sm text-neutral-600">{details.join(" · ")}</p>}
                <p className="mt-1 text-xs text-neutral-500">
                  {r.actor_label} · {formatDateTime(r.created_at)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
