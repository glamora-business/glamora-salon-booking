import { formatDateTime, formatDuration, formatINR, REWARDS_ENABLED } from "@app/core";
import { getMyAppointments, type CustomerAppointment } from "@app/db";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { getT } from "@/i18n/server";
import type { MessageKey } from "@/i18n/messages/en";
import { SalonCover } from "@/components/salon-card";
import { Alert, Badge, ButtonLink, Card, EmptyState } from "@/components/ui";
import { getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BookingConfirmation } from "./booking-confirmation";
import { CancelButton, PayNowButton, ReviewForm } from "./client-parts";
import { RescheduleButton } from "./reschedule-button";
import { WaitlistSection } from "./waitlist-section";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

export const metadata = { title: "My bookings" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ booked?: string; payment?: string }> }) {
  const user = await requireUser("/account");
  const profile = await getProfile();
  const t = await getT();
  const { booked, payment } = await searchParams;
  const appointments = await getMyAppointments(await createClient(), user.id);
  const now = Date.now();
  const upcoming = appointments
    .filter((a) => new Date(a.starts_at).getTime() > now && ["booked", "confirmed"].includes(a.status))
    .reverse();
  const past = appointments.filter((a) => !upcoming.includes(a));

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[1fr_320px] lg:gap-10 lg:px-8">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("account.title")}</h1>
        {booked && payment === "pending" ? (
          <div className="mt-4">
            <Alert tone="amber">{t("account.held")}</Alert>
          </div>
        ) : (
          booked && (
            <>
              <div className="mt-4">
                <Alert tone="green">{t("account.confirmed")}</Alert>
              </div>
              <BookingConfirmation appointmentId={booked} userId={user.id} />
            </>
          )
        )}

        <h2 className="mb-4 mt-8 text-lg font-semibold">{t("account.upcoming")}</h2>
        {upcoming.length ? (
          <div className="space-y-4">
            {upcoming.map((a) => (
              <AppointmentCard key={a.id} a={a} t={t} upcoming />
            ))}
          </div>
        ) : (
          <EmptyState title={t("account.noUpcoming")} description={t("account.noUpcomingText")} action={<ButtonLink href="/search">{t("account.findSalon")}</ButtonLink>} />
        )}

        <WaitlistSection />

        {past.length > 0 && (
          <>
            <h2 className="mb-4 mt-10 text-lg font-semibold">{t("account.past")}</h2>
            <div className="space-y-4">
              {past.map((a) => (
                <AppointmentCard key={a.id} a={a} t={t} userId={user.id} />
              ))}
            </div>
          </>
        )}
      </div>

      <aside>
        <Card className="p-5 text-center sm:p-6">
          <Avatar url={profile?.avatar_url} name={profile?.full_name} gender={profile?.gender} size={80} className="mx-auto ring-4 ring-brand-100" />
          <h2 className="mt-3 font-semibold">{profile?.full_name || t("profile.title")}</h2>
          <p className="mt-0.5 break-all text-sm text-neutral-500">{profile?.email}</p>
          <ButtonLink href="/account/profile" variant="outline" size="sm" className="mt-4">
            {t("profile.edit")}
          </ButtonLink>
          {REWARDS_ENABLED && (
            <ButtonLink href="/account/rewards" variant="ghost" size="sm" className="mt-2">
              {t("nav.rewards")}
            </ButtonLink>
          )}
        </Card>
      </aside>
    </div>
  );
}

function AppointmentCard({ a, t, upcoming, userId }: { a: CustomerAppointment; t: T; upcoming?: boolean; userId?: string }) {
  const tone = a.status === "cancelled" || a.status === "no_show" ? "red" : a.status === "completed" ? "green" : "brand";
  const canReview = !upcoming && userId && !a.review && !["cancelled", "no_show"].includes(a.status);
  const awaiting = a.payment_status === "pending" && a.status !== "cancelled" && !!a.payment_expires_at && new Date(a.payment_expires_at).getTime() > Date.now();
  // Same 2-hour cut-off as cancelling; at most 2 reschedules; not while a payment is still pending.
  const canReschedule =
    !!upcoming && !awaiting && a.payment_status !== "pending" && (a.reschedule_count ?? 0) < 2 && new Date(a.starts_at).getTime() > Date.now() + 2 * 60 * 60 * 1000;
  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row">
      <Link href={`/s/${a.business?.slug}`} className="aspect-[2/1] w-full shrink-0 overflow-hidden rounded-xl sm:aspect-auto sm:h-24 sm:w-32">
        <SalonCover name={a.business?.name ?? ""} url={a.business?.cover_url ?? null} sizes="(min-width: 640px) 128px, 100vw" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/s/${a.business?.slug}`} className="font-semibold">
            {a.business?.name}
          </Link>
          <Badge tone={tone}>{t(`status.${a.status}` as MessageKey)}</Badge>
          {awaiting && <Badge tone="amber">{t("account.awaiting")}</Badge>}
          {a.payment_status === "paid" && <Badge tone="green">{t("account.paidOnline", { amount: formatINR(a.amount_paid_online) })}</Badge>}
          {a.payment_status === "refund_pending" && <Badge tone="amber">{t("account.refundPending")}</Badge>}
          {a.payment_status === "refunded" && <Badge tone="neutral">{t("account.refunded", { amount: formatINR(a.amount_paid_online) })}</Badge>}
        </div>
        <p className="mt-1 text-sm">{formatDateTime(a.starts_at)}</p>
        <p className="text-sm text-neutral-500">
          {t("account.detail", { service: a.service?.name ?? "", duration: formatDuration(a.service?.duration_min ?? 0), staff: a.staff?.name ?? "", price: formatINR(a.price) })}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {awaiting && <PayNowButton id={a.id} label={Number(a.amount_due_online) > 0 ? t("account.payNow", { amount: formatINR(a.amount_due_online) }) : t("account.payVisit")} />}
          {canReschedule && <RescheduleButton id={a.id} businessId={a.business_id} serviceId={a.service_id} />}
          {upcoming && <CancelButton id={a.id} />}
          {!upcoming && (
            <ButtonLink href={`/s/${a.business?.slug}/book?service=${a.service_id}`} variant="outline" size="sm">
              {t("account.bookAgain")}
            </ButtonLink>
          )}
          {a.status === "completed" && (
            <ButtonLink href={`/receipt/${a.id}`} target="_blank" variant="outline" size="sm">
              {t("account.receipt")}
            </ButtonLink>
          )}
          {a.review && <span className="text-sm text-neutral-500">{t("account.rated", { n: a.review.rating })}</span>}
        </div>
        {canReview && <ReviewForm appointmentId={a.id} businessId={a.business_id} userId={userId} />}
      </div>
    </Card>
  );
}
