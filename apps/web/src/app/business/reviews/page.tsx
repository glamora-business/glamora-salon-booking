import { formatDate } from "@app/core";
import { Gallery } from "@/components/gallery";
import { Card, EmptyState, PageHeader, Stars } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { ReplyForm } from "./reply-form";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const { business, supabase } = await requireBusiness();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, comment, photos, owner_reply, created_at")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const reviews = (data ?? []) as { id: string; rating: number; comment: string | null; photos: string[] | null; owner_reply: string | null; created_at: string }[];
  const waiting = reviews.filter((r) => !r.owner_reply).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Reviews" description={reviews.length ? `${reviews.length} reviews${waiting ? ` · ${waiting} without a reply` : ""}` : undefined} />
      {reviews.length === 0 ? (
        <EmptyState title="No reviews yet" description="After a visit, customers can rate you and add photos. Replies you post here are public." />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <Card key={r.id} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <Stars rating={r.rating} />
                <span className="text-xs text-neutral-500">{formatDate(r.created_at, { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
              {r.comment ? <p className="mt-2 text-sm">{r.comment}</p> : <p className="mt-2 text-sm text-neutral-500">Rating only, no comment.</p>}
              {r.photos && r.photos.length > 0 && <Gallery compact photos={r.photos.map((url, i) => ({ id: `${r.id}-${i}`, url }))} name={business.name} />}
              <ReplyForm reviewId={r.id} current={r.owner_reply} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
