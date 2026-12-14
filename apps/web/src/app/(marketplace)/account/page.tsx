import { APPOINTMENT_STATUS_LABEL, formatDateTime, formatDuration, formatINR } from "@app/core";
import { getMyAppointments, type CustomerAppointment } from "@app/db";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { getT } from "@/i18n/server";
import { SalonCover } from "@/components/salon-card";
import { Alert, Badge, ButtonLink, Card, EmptyState } from "@/components/ui";
import { getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CancelButton, PayNowButton, ReviewForm } from "./client-parts";
import { RescheduleButton } from "./reschedule-button";
import { WaitlistSection } from "./waitlist-section";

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
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My bookings</h1>
        {booked && payment === "pending" ? (
          <div className="mt-4">
            <Alert tone="amber">Your slot is held for 15 minutes. Complete the payment below to confirm it, or it will be released.</Alert>
          </div>
        ) : (
          booked && (
            <div className="mt-4">
              <Alert tone="green">Your booking is confirmed! We’ve sent the details to your email.</Alert>
            </div>
          )
        )}

        <h2 className="mb-4 mt-8 text-lg font-semibold">Upcoming</h2>
        {upcoming.length ? (
          <div className="space-y-4">
            {upcoming.map((a) => (
              <AppointmentCard key={a.id} a={a} upcoming />
            ))}
          </div>
        ) : (
          <EmptyState title="No upcoming appointments" description="Your next booking will show up here." action={<ButtonLink href="/search">Find a salon</ButtonLink>} />
        )}

        <WaitlistSection />

        {past.length > 0 && (
          <>
            <h2 className="mb-4 mt-10 text-lg font-semibold">Past</h2>
            <div className="space-y-4">
              {past.map((a) => (
                <AppointmentCard key={a.id} a={a} userId={user.id} />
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
        </Card>
      </aside>
    </div>
  );
}

function AppointmentCard({ a, upcoming, userId }: { a: CustomerAppointment; upcoming?: boolean; userId?: string }) {
  const tone = a.status === "cancelled" || a.status === "no_show" ? "red" : a.status === "completed" ? "green" : "brand";
  const canReview = !upcoming && userId && !a.review && !["cancelled", "no_show"].includes(a.status);
  const awaiting = a.payment_status === "pending" && a.status !== "cancelled" && !!a.payment_expires_at && new Date(a.payment_expires_at).getTime() > Date.now();
  // Same 2-hour cut-off as cancelling; at most 2 reschedules; not while a payment is still pending.
  const canReschedule =
    !!upcoming && !awaiting && a.payment_status !== "pending" && (a.reschedule_count ?? 0) < 2 && new Date(a.starts_at).getTime() > Date.now() + 2 * 60 * 60 * 1000;
  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row">
      <Link href={`/s/${a.business?.slug}`} className="aspect-[2/1] w-full shrink-0 overflow-hidden rounded-xl sm:aspect-auto sm:h-24 sm:w-32">
        <SalonCover name={a.business?.name ?? ""} url={a.business?.cover_url ?? null} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/s/${a.business?.slug}`} className="font-semibold">
            {a.business?.name}
          </Link>
          <Badge tone={tone}>{APPOINTMENT_STATUS_LABEL[a.status]}</Badge>
          {awaiting && <Badge tone="amber">Awaiting payment</Badge>}
          {a.payment_status === "paid" && <Badge tone="green">Paid online {formatINR(a.amount_paid_online)}</Badge>}
          {a.payment_status === "refund_pending" && <Badge tone="amber">Refund in progress</Badge>}
          {a.payment_status === "refunded" && <Badge tone="neutral">Refunded {formatINR(a.amount_paid_online)}</Badge>}
        </div>
        <p className="mt-1 text-sm">{formatDateTime(a.starts_at)}</p>
        <p className="text-sm text-neutral-500">
          {a.service?.name} · {formatDuration(a.service?.duration_min ?? 0)} · with {a.staff?.name} · {formatINR(a.price)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {awaiting && <PayNowButton id={a.id} label={`Pay ${formatINR(a.amount_due_online)} now`} />}
          {canReschedule && <RescheduleButton id={a.id} businessId={a.business_id} serviceId={a.service_id} />}
          {upcoming && <CancelButton id={a.id} />}
          {!upcoming && (
            <ButtonLink href={`/s/${a.business?.slug}/book?service=${a.service_id}`} variant="outline" size="sm">
              Book again
            </ButtonLink>
          )}
          {a.status === "completed" && (
            <ButtonLink href={`/receipt/${a.id}`} target="_blank" variant="outline" size="sm">
              Receipt
            </ButtonLink>
          )}
          {a.review && <span className="text-sm text-neutral-500">You rated {a.review.rating}★</span>}
        </div>
        {canReview && <ReviewForm appointmentId={a.id} businessId={a.business_id} userId={userId} />}
      </div>
    </Card>
  );
}
