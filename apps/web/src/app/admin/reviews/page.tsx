import { formatDate } from "@app/core";
import { Badge, Button, Card, EmptyState, PageHeader, Stars } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { setReviewHidden } from "../actions";

export const metadata = { title: "Reviews" };

export default async function ReviewsAdminPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requirePlatformAdmin("reviews");
  const { show } = await searchParams;
  const onlyHidden = show === "hidden";
  const db = createServiceClient();
  let query = db.from("reviews").select("id, rating, comment, photos, owner_reply, is_hidden, created_at, business:businesses(name), author:profiles(full_name)").order("created_at", { ascending: false }).limit(100);
  if (onlyHidden) query = query.eq("is_hidden", true);
  const { data } = await query;
  const rows = (data ?? []) as unknown as { id: string; rating: number; comment: string | null; owner_reply: string | null; is_hidden: boolean; created_at: string; business: { name: string } | null; author: { full_name: string | null } | null }[];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Reviews" description="Hide reviews that break the rules. Hidden reviews leave the salon page and its rating; the author and salon still see them." />
      <div className="mb-4 flex gap-2 text-sm">
        <a href="/admin/reviews" className={`rounded-full px-4 py-2 font-medium ${!onlyHidden ? "bg-brand-600 text-white" : "bg-white ring-1 ring-neutral-200"}`}>Latest</a>
        <a href="/admin/reviews?show=hidden" className={`rounded-full px-4 py-2 font-medium ${onlyHidden ? "bg-brand-600 text-white" : "bg-white ring-1 ring-neutral-200"}`}>Hidden</a>
      </div>
      {rows.length === 0 ? <EmptyState title="No reviews" /> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><Stars rating={r.rating} />{r.is_hidden && <Badge tone="red">Hidden</Badge>}</div>
                <span className="text-xs text-neutral-500">{formatDate(r.created_at, { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">{r.author?.full_name ?? "Customer"} on {r.business?.name ?? "a salon"}</p>
              {r.comment && <p className="mt-2 whitespace-pre-wrap text-sm">{r.comment}</p>}
              {r.owner_reply && <p className="mt-2 rounded-lg bg-neutral-50 p-2 text-sm text-neutral-600">Salon reply: {r.owner_reply}</p>}
              <form action={setReviewHidden} className="mt-3">
                <input type="hidden" name="review_id" value={r.id} />
                <input type="hidden" name="hidden" value={String(!r.is_hidden)} />
                <Button size="sm" variant={r.is_hidden ? "outline" : "danger"}>{r.is_hidden ? "Show again" : "Hide review"}</Button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
