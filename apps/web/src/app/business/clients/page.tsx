import { CLIENT_TAGS, CLIENT_TAG_LABEL, formatDate, isClientTag } from "@app/core";
import Link from "next/link";
import { buttonClass, Card, cn, EmptyState, Input, PageHeader } from "@/components/ui";
import { ClientTagBadges } from "./tag-badges";
import { requireBusiness } from "@/lib/auth";
import { NewClientButton } from "./client-form";
import { ImportClientsButton } from "./import-clients";

export const metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string }> }) {
  const { business, supabase } = await requireBusiness("operate");
  const { q = "", tag = "" } = await searchParams;
  const activeTag = isClientTag(tag) ? tag : null;
  let query = supabase.from("clients").select("*").eq("business_id", business.id).order("created_at", { ascending: false }).limit(200);
  if (q) {
    const term = q.replace(/[%,()]/g, "");
    query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`);
  }
  if (activeTag) query = query.contains("tags", [activeTag]);
  const { data: clients } = await query;
  const { count } = await supabase.from("clients").select("*", { count: "exact", head: true }).eq("business_id", business.id);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Clients" description={`${count ?? 0} clients`} actions={<><Link href="/business/clients/due-back" className={buttonClass("outline")}>Due back</Link><NewClientButton /><ImportClientsButton /></>} />
      <form className="mb-4">
        <Input name="q" defaultValue={q} placeholder="Search by name, mobile or email" />
        {activeTag && <input type="hidden" name="tag" value={activeTag} />}
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        {[null, ...CLIENT_TAGS].map((t) => (
          <Link
            key={t ?? "all"}
            href={t ? `/business/clients?tag=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}` : `/business/clients${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            className={cn("rounded-full border px-3 py-1 text-sm", t === activeTag ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50")}
          >
            {t ? CLIENT_TAG_LABEL[t] : "All"}
          </Link>
        ))}
      </div>
      {!clients?.length ? (
        <EmptyState title={q ? "No matching clients" : "No clients yet"} description="Clients are added automatically when they book online. You can also add them yourself or import your existing list from a CSV file." />
      ) : (
        <Card className="divide-y divide-neutral-200">
          {clients.map((c) => (
            <Link key={c.id} href={`/business/clients/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-neutral-50 sm:gap-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-700">{c.full_name[0]}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.full_name}</p>
                <ClientTagBadges tags={c.tags} className="mt-0.5" />
                <p className="truncate text-sm text-neutral-500">{[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}</p>
              </div>
              <p className="hidden shrink-0 text-xs text-neutral-400 sm:block">Added {formatDate(c.created_at, { day: "numeric", month: "short", year: "numeric" })}</p>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
