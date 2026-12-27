import { packageState, sessionsLeft } from "@app/core";
import { getSalonBySlug } from "@app/db";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { isPaymentsConfigured } from "@/lib/razorpay";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getBalance, getPackagePurchases } from "@/lib/wallet";
import { BookingFlow } from "./booking-flow";

export const metadata = { title: "Book an appointment" };

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; staff?: string; date?: string; time?: string }>;
}) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();
  const db = await createClient();
  const salon = await getSalonBySlug(db, slug);
  if (!salon) notFound();
  if (!salon.services.some((s) => s.online_booking)) {
    const t = await getT();
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-bold tracking-tight">{salon.business.name}</h1>
        <p className="mt-3 text-neutral-600">{t("salon.noServicesLong")}</p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink href={`/s/${salon.business.slug}`} variant="outline">
            {t("salon.backToSalon")}
          </ButtonLink>
          <ButtonLink href="/search">{t("nav.findSalon")}</ButtonLink>
        </div>
      </div>
    );
  }
  const user = await getUser();
  // Wallet credit and package sessions that can pay for a booking at this salon (empty when logged out).
  const credit = user ? await getBalance(db, user.id) : 0;
  const packages = user
    ? (await getPackagePurchases(db, user.id, salon.business.id))
        .filter((p) => p.kind === "sessions" && p.service_id && packageState(p) === "active")
        .map((p) => ({ id: p.id, name: p.name, service_id: p.service_id as string, left: sessionsLeft(p) }))
    : [];
  const initial = await searchParams;

  return (
    <BookingFlow
      business={{ id: salon.business.id, name: salon.business.name, slug: salon.business.slug, area: salon.business.area, city: salon.business.city, cover_url: salon.business.cover_url }}
      services={salon.services.filter((s) => s.online_booking)}
      categories={salon.categories}
      staff={salon.staff}
      staffServices={salon.staffServices}
      payment={salon.business.payment_mode !== "none" && isPaymentsConfigured() ? { mode: salon.business.payment_mode, depositPercent: salon.business.deposit_percent } : null}
      isLoggedIn={Boolean(user)}
      credit={credit}
      packages={packages}
      initial={initial}
    />
  );
}
