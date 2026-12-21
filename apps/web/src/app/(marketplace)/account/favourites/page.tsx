import { MapPin } from "lucide-react";
import Link from "next/link";
import { FavouriteButton } from "@/components/favourite-button";
import { SalonCover } from "@/components/salon-card";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Favourites" };

type Saved = { business: { id: string; name: string; slug: string; category: string; area: string | null; city: string; cover_url: string | null } | null };

export default async function FavouritesPage() {
  const user = await requireUser("/account/favourites");
  const t = await getT();
  const { data } = await (await createClient())
    .from("favourites")
    .select("created_at, business:businesses(id, name, slug, category, area, city, cover_url)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const salons = ((data ?? []) as unknown as Saved[]).map((r) => r.business).filter((b): b is NonNullable<Saved["business"]> => !!b);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("fav.title")}</h1>
      {salons.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={t("fav.empty.title")}
            description={t("fav.empty.text")}
            action={<ButtonLink href="/search">{t("nav.findSalon")}</ButtonLink>}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {salons.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <Link href={`/s/${b.slug}`} className="block aspect-[2/1] overflow-hidden bg-neutral-100">
                <SalonCover name={b.name} url={b.cover_url} category={b.category} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              </Link>
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <Link href={`/s/${b.slug}`} className="font-semibold hover:text-brand-700">
                    {b.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-sm text-neutral-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden />
                    <span className="truncate">{[b.area, b.city].filter(Boolean).join(", ")}</span>
                  </p>
                </div>
                <FavouriteButton businessId={b.id} saved signedIn className="shrink-0 border border-neutral-200" />
              </div>
              <div className="flex gap-2 px-4 pb-4">
                <ButtonLink href={`/s/${b.slug}/book`} size="sm">
                  {t("fav.bookAgain")}
                </ButtonLink>
                <ButtonLink href={`/s/${b.slug}`} variant="outline" size="sm">
                  {t("fav.view")}
                </ButtonLink>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
