import { site } from "@/config/site";
import { loadCover, OG_SIZE, renderCard } from "@/lib/og-card";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const alt = `${site.name} salon`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) return renderCard({ title: site.name, subtitle: site.tagline });
  const db = await createClient();
  const { data: b } = await db.from("businesses").select("id, name, category, city, area, cover_url").eq("slug", slug).maybeSingle();
  if (!b) return renderCard({ title: site.name, subtitle: site.tagline });

  const [reviews, services, cover] = await Promise.all([
    db.from("reviews").select("rating").eq("business_id", b.id),
    db.from("services").select("price").eq("business_id", b.id).eq("is_active", true).eq("online_booking", true).order("price").limit(1),
    loadCover(b.cover_url),
  ]);
  const ratings = (reviews.data ?? []).map((r: { rating: number }) => r.rating);
  const rating = ratings.length ? ratings.reduce((s: number, n: number) => s + n, 0) / ratings.length : null;
  const from = (services.data as { price: number }[] | null)?.[0]?.price;

  return renderCard({
    title: b.name,
    badge: b.category,
    subtitle: [b.area, b.city].filter(Boolean).join(", "),
    coverDataUrl: cover,
    rating,
    reviews: ratings.length,
    footer: from != null ? `From Rs ${Math.round(Number(from)).toLocaleString("en-IN")}` : "Book online",
  });
}
