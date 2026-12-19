import { formatDate } from "@app/core";
import Link from "next/link";
import { Badge, Button, Card, EmptyState, PageHeader, Select, Textarea } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { updateSupportItem } from "../actions";

export const metadata = { title: "Support" };

const CONTACT = ["new", "replied", "closed"];
const CALLBACK = ["new", "contacted", "onboarded", "not_interested"];

function Controls({ id, kind, status, note }: { id: string; kind: "contact" | "callback"; status: string; note: string | null }) {
  return (
    // The key makes the form start fresh from the saved values after each save (React resets forms to their old defaults).
    <form key={`${status}|${note ?? ""}`} action={updateSupportItem} className="mt-3 space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <Textarea name="note" defaultValue={note ?? ""} rows={2} maxLength={1000} placeholder="Internal note (only admins see this)" aria-label="Internal note" />
      <div className="flex items-center gap-2">
        <Select name="status" defaultValue={status} className="w-auto">
          {(kind === "contact" ? CONTACT : CALLBACK).map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </Select>
        <Button size="sm" variant="outline">Save</Button>
      </div>
    </form>
  );
}

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePlatformAdmin("support");
  const { tab } = await searchParams;
  const active = tab === "callbacks" ? "callbacks" : "messages";
  const db = createServiceClient();
  const [messages, callbacks] = await Promise.all([
    db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("callback_requests").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  const m = (messages.data ?? []) as { id: string; name: string; contact: string; role: string; message: string; status: string; admin_note: string | null; created_at: string }[];
  const c = (callbacks.data ?? []) as { id: string; name: string; salon_name: string; city: string; phone: string; message: string | null; status: string; admin_note: string | null; created_at: string }[];
  const newM = m.filter((x) => x.status === "new").length;
  const newC = c.filter((x) => x.status === "new").length;
  const date = (d: string) => formatDate(d, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const tabClass = (on: boolean) => `rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-brand-600 text-white" : "bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-100"}`;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Support" description="Messages and callback requests from the website." />
      <div className="mb-4 flex gap-2">
        <Link href="/admin/support" className={tabClass(active === "messages")}>Messages{newM ? ` (${newM} new)` : ""}</Link>
        <Link href="/admin/support?tab=callbacks" className={tabClass(active === "callbacks")}>Callbacks{newC ? ` (${newC} new)` : ""}</Link>
      </div>
      {active === "messages" ? (
        m.length === 0 ? <EmptyState title="No messages yet" /> : (
          <div className="space-y-3">
            {m.map((x) => (
              <Card key={x.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{x.name} <span className="font-normal text-neutral-500">· {x.contact}</span></p>
                  <div className="flex items-center gap-2"><Badge>{x.role}</Badge><Badge tone={x.status === "new" ? "amber" : "green"}>{x.status}</Badge></div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm">{x.message}</p>
                <p className="mt-1 text-xs text-neutral-500">{date(x.created_at)}</p>
                <Controls id={x.id} kind="contact" status={x.status} note={x.admin_note} />
              </Card>
            ))}
          </div>
        )
      ) : c.length === 0 ? <EmptyState title="No callback requests yet" /> : (
        <div className="space-y-3">
          {c.map((x) => (
            <Card key={x.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{x.salon_name} <span className="font-normal text-neutral-500">· {x.city}</span></p>
                <Badge tone={x.status === "new" ? "amber" : x.status === "onboarded" ? "green" : "neutral"}>{x.status.replace("_", " ")}</Badge>
              </div>
              <p className="mt-1 text-sm">{x.name} · <a className="text-brand-700 underline" href={`tel:${x.phone}`}>{x.phone}</a></p>
              {x.message && <p className="mt-2 whitespace-pre-wrap text-sm">{x.message}</p>}
              <p className="mt-1 text-xs text-neutral-500">{date(x.created_at)}</p>
              <Controls id={x.id} kind="callback" status={x.status} note={x.admin_note} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
