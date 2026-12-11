"use client";

import {
  addDays,
  formatDateTime,
  formatDay,
  formatDuration,
  formatINR,
  formatTime,
  istDateString,
  type AvailableSlot,
  type Service,
  type ServiceCategory,
  type Staff,
} from "@app/core";
import { ArrowLeft, Check, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { SalonCover } from "@/components/salon-card";
import { Alert, Button, Card, cn, Input, Textarea } from "@/components/ui";
import type { PaymentSession } from "@/lib/payment-types";
import { openCheckout } from "@/lib/razorpay-checkout";
import { confirmBooking, fetchSlots, previewPromo, startPaidBooking, verifyPayment } from "./actions";

type Step = "service" | "staff" | "time" | "confirm";

export function BookingFlow(props: {
  business: { id: string; name: string; slug: string; area: string | null; city: string; cover_url: string | null };
  services: Service[];
  categories: ServiceCategory[];
  staff: Staff[];
  staffServices: { staff_id: string; service_id: string }[];
  /** Set when this salon takes online payments (deposit or full amount). */
  payment: { mode: "deposit" | "full"; depositPercent: number } | null;
  isLoggedIn: boolean;
  initial: { service?: string; staff?: string; date?: string; time?: string };
}) {
  const { business, services, categories, staff, staffServices, payment, isLoggedIn, initial } = props;
  const router = useRouter();
  const today = istDateString();

  const [serviceId, setServiceId] = useState<string | null>(initial.service ?? null);
  const [staffId, setStaffId] = useState<string | null>(initial.staff && initial.staff !== "any" ? initial.staff : null);
  const [date, setDate] = useState(initial.date ?? today);
  const [slot, setSlot] = useState<AvailableSlot | null>(initial.time ? { slot_start: initial.time, staff_id: initial.staff ?? "" } : null);
  const [step, setStep] = useState<Step>(() => {
    if (!initial.service) return "service";
    if (initial.time) return "confirm";
    if (initial.staff) return "time";
    return "staff";
  });
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string | null; discount: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const service = services.find((s) => s.id === serviceId) ?? null;
  const eligibleStaff = useMemo(
    () => staff.filter((m) => staffServices.some((x) => x.staff_id === m.id && x.service_id === serviceId)),
    [staff, staffServices, serviceId],
  );
  const chosenStaff = staff.find((m) => m.id === (slot?.staff_id || staffId));

  useEffect(() => {
    if (step !== "time" || !serviceId) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetchSlots(business.id, serviceId, date, staffId)
      .then((s) => !cancelled && setSlots(s))
      .catch(() => !cancelled && setSlots([]))
      .finally(() => !cancelled && setLoadingSlots(false));
    return () => {
      cancelled = true;
    };
  }, [step, serviceId, staffId, date, business.id]);

  // With "any professional", show each start time once.
  const uniqueSlots = useMemo(() => {
    const seen = new Set<string>();
    return slots.filter((s) => (seen.has(s.slot_start) ? false : (seen.add(s.slot_start), true)));
  }, [slots]);

  const groups = [
    ...categories.map((c) => ({ name: c.name, items: services.filter((s) => s.category_id === c.id) })),
    { name: "Other", items: services.filter((s) => !s.category_id) },
  ].filter((g) => g.items.length);

  // Reset the applied code when the service changes; look for an auto-applied offer on the confirm step.
  useEffect(() => {
    setPromo(null);
    setPromoError(null);
    if (!(step === "confirm" && isLoggedIn && serviceId)) return;
    let cancelled = false;
    previewPromo(business.id, serviceId, "").then((r) => {
      if (!cancelled && r.ok && r.discount > 0) setPromo({ code: null, discount: r.discount });
    });
    return () => {
      cancelled = true;
    };
  }, [step, isLoggedIn, serviceId, business.id]);

  async function applyPromo() {
    if (!service || !promoInput.trim()) return;
    setPromoError(null);
    const r = await previewPromo(business.id, service.id, promoInput);
    if (r.ok) setPromo({ code: r.code, discount: r.discount });
    else setPromoError(r.error);
  }

  const discount = promo?.discount ?? 0;
  const total = service ? Math.max(0, service.price - discount) : 0;

  // Estimate only: the server recomputes the amount from the stored price and the salon's settings.
  const dueNow = payment ? (payment.mode === "full" ? total : Math.round(total * payment.depositPercent) / 100) : 0;
  const payOnline = dueNow >= 1;
  const actionLabel = payOnline ? `Pay ${formatINR(dueNow)} & confirm` : "Confirm booking";

  function runCheckout(session: PaymentSession) {
    openCheckout(session, {
      onSuccess: (r) => {
        startTransition(async () => {
          const v = await verifyPayment({
            appointmentId: session.appointmentId,
            orderId: r.razorpay_order_id,
            paymentId: r.razorpay_payment_id,
            signature: r.razorpay_signature,
          });
          if (v.ok) router.push(`/account?booked=${session.appointmentId}`);
          else setError(v.error);
        });
      },
      // Closing the window keeps the slot held for 15 minutes; the account page lets them pay from there.
      onDismiss: () => router.push(`/account?payment=pending&booked=${session.appointmentId}`),
      onFailed: (message) => setError(message),
    });
  }

  function onConfirm() {
    if (!service || !slot) return;
    if (!isLoggedIn) {
      const qs = new URLSearchParams({ service: service.id, staff: slot.staff_id || "any", date, time: slot.slot_start });
      router.push(`/login?next=${encodeURIComponent(`/s/${business.slug}/book?${qs}`)}`);
      return;
    }
    setError(null);
    startTransition(async () => {
      if (payOnline) {
        const res = await startPaidBooking({
          businessId: business.id,
          serviceId: service.id,
          staffId: slot.staff_id || staffId,
          startsAt: slot.slot_start,
          notes,
          couponCode: promo?.code ?? null,
        });
        if (!res.ok) return setError(res.error);
        if (!res.payment) return router.push(`/account?booked=${res.id}`);
        return runCheckout(res.payment);
      }
      const res = await confirmBooking({
        businessId: business.id,
        serviceId: service.id,
        staffId: slot.staff_id || staffId,
        startsAt: slot.slot_start,
        notes,
        couponCode: promo?.code ?? null,
      });
      if (res.ok) router.push(`/account?booked=${res.id}`);
      else setError(res.error);
    });
  }

  const back: Record<Step, Step | null> = { service: null, staff: "service", time: "staff", confirm: "time" };
  const titles: Record<Step, string> = {
    service: "Select a service",
    staff: "Select a professional",
    time: "Select a time",
    confirm: "Review and confirm",
  };

  return (
    <div className={cn("mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1fr_360px] lg:px-8 lg:pb-8", service && "pb-28")}>
      <div className="min-w-0">
        <div className="mb-5 flex items-center gap-3 sm:mb-6">
          {back[step] ? (
            <button onClick={() => setStep(back[step]!)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neutral-200 hover:bg-neutral-50" aria-label="Back">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link href={`/s/${business.slug}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neutral-200 hover:bg-neutral-50" aria-label="Back to salon">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-neutral-500">
              Step {["service", "staff", "time", "confirm"].indexOf(step) + 1} of 4
            </p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{titles[step]}</h1>
          </div>
        </div>

        {step === "service" && (
          <div className="space-y-8">
            {groups.map((g) => (
              <div key={g.name}>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">{g.name}</h2>
                <div className="space-y-3">
                  {g.items.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setServiceId(s.id);
                        setStaffId(null);
                        setSlot(null);
                        setStep("staff");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition hover:border-neutral-400",
                        s.id === serviceId ? "border-brand-600 ring-2 ring-brand-100" : "border-neutral-200",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-sm text-neutral-500">{formatDuration(s.duration_min)}</p>
                        <p className="mt-1 text-sm font-semibold">{formatINR(s.price)}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-neutral-300 px-3 py-1.5 text-sm font-medium">Select</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === "staff" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            <StaffTile
              label="Any professional"
              sub="for maximum availability"
              icon={<Users className="h-7 w-7" />}
              selected={staffId === null}
              onClick={() => {
                setStaffId(null);
                setSlot(null);
                setStep("time");
              }}
            />
            {eligibleStaff.map((m) => (
              <StaffTile
                key={m.id}
                label={m.name}
                sub={m.title ?? ""}
                color={m.color}
                selected={staffId === m.id}
                onClick={() => {
                  setStaffId(m.id);
                  setSlot(null);
                  setStep("time");
                }}
              />
            ))}
          </div>
        )}

        {step === "time" && (
          <div>
            <div className="no-scrollbar scroll-snap-x -mx-4 flex scroll-px-4 gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
              {Array.from({ length: 21 }, (_, i) => addDays(today, i)).map((d) => (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={cn(
                    "flex w-16 shrink-0 flex-col items-center rounded-2xl border py-3 text-sm",
                    d === date ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 hover:border-neutral-400",
                  )}
                >
                  <span className="text-xs opacity-70">{formatDay(d, { weekday: "short" })}</span>
                  <span className="text-lg font-bold">{formatDay(d, { day: "numeric" })}</span>
                  <span className="text-xs opacity-70">{formatDay(d, { month: "short" })}</span>
                </button>
              ))}
            </div>
            <div className="mt-6">
              {loadingSlots ? (
                <p className="text-neutral-500">Checking availability…</p>
              ) : uniqueSlots.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="font-semibold">No availability on {formatDay(date, { weekday: "long", day: "numeric", month: "long" })}</p>
                  <p className="mt-1 text-sm text-neutral-500">Try another date{staffId ? " or any professional" : ""}.</p>
                  <Button variant="outline" className="mt-4" onClick={() => setDate(addDays(date, 1))}>
                    Next day
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
                  {uniqueSlots.map((s) => (
                    <button
                      key={s.slot_start}
                      onClick={() => {
                        setSlot(s);
                        setStep("confirm");
                      }}
                      className="rounded-xl border border-neutral-200 py-3 text-sm font-semibold hover:border-neutral-950"
                    >
                      {formatTime(s.slot_start)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === "confirm" && (
          <div className="space-y-4">
            {isLoggedIn && (
              <div>
                <label htmlFor="promo" className="mb-1.5 block text-sm font-medium">
                  Promo code
                </label>
                <div className="flex gap-2">
                  <Input
                    id="promo"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    maxLength={20}
                    autoComplete="off"
                    className="uppercase"
                  />
                  <Button type="button" variant="outline" onClick={applyPromo} disabled={!promoInput.trim()}>
                    Apply
                  </Button>
                </div>
                {promoError && <p className="mt-1.5 text-sm text-red-600" role="alert">{promoError}</p>}
                {promo && (
                  <p className="mt-1.5 text-sm font-medium text-emerald-700" role="status">
                    {promo.code ? `Code ${promo.code} applied` : "Offer applied"}: you save {formatINR(promo.discount)}
                  </p>
                )}
              </div>
            )}
            <Textarea placeholder="Notes for the salon (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
            <p className="text-sm text-neutral-500">
              {payOnline
                ? payment?.mode === "full"
                  ? `You pay ${formatINR(dueNow)} now to confirm. `
                  : `You pay a ${payment?.depositPercent}% deposit (${formatINR(dueNow)}) now and ${formatINR(total - dueNow)} at the venue. `
                : "Pay at the venue. "}
              Free cancellation up to 2 hours before your appointment{payOnline ? ", with your online payment refunded" : ""}.{payOnline ? " The slot is held for 15 minutes while you pay." : ""}
            </p>
            {error && <Alert>{error}</Alert>}
          </div>
        )}
      </div>

      <aside className={cn("lg:sticky lg:top-24 lg:block lg:self-start", step !== "confirm" && "hidden")}>
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-neutral-200 p-4">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <SalonCover name={business.name} url={business.cover_url} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{business.name}</p>
              <p className="text-sm text-neutral-500">{[business.area, business.city].filter(Boolean).join(", ")}</p>
            </div>
          </div>
          <div className="space-y-3 p-4 text-sm">
            {service ? (
              <div className="flex justify-between gap-4">
                <div>
                  <p className="font-semibold">{service.name}</p>
                  <p className="text-neutral-500">
                    {formatDuration(service.duration_min)}
                    {chosenStaff && ` with ${chosenStaff.name}`}
                  </p>
                </div>
                <p className="font-semibold">{formatINR(service.price)}</p>
              </div>
            ) : (
              <p className="text-neutral-500">No service selected</p>
            )}
            {slot && <p className="text-neutral-700">{formatDateTime(slot.slot_start)}</p>}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-200 pt-3 font-bold">
              <span>Total</span>
              <span>{service ? formatINR(total) : "—"}</span>
            </div>
          </div>
          {step === "confirm" && (
            <div className="hidden p-4 pt-0 lg:block">
              <Button size="lg" className="w-full" onClick={onConfirm} disabled={pending}>
                {pending ? "Booking…" : isLoggedIn ? actionLabel : "Log in to confirm"}
              </Button>
            </div>
          )}
        </Card>
      </aside>

      {service && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pt-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <div className="min-w-0 text-sm">
              <p className="font-bold">{formatINR(total)}</p>
              <p className="truncate text-neutral-500">
                {service.name} · {formatDuration(service.duration_min)}
              </p>
            </div>
            {step === "confirm" ? (
              <Button size="lg" className="shrink-0" onClick={onConfirm} disabled={pending}>
                {pending ? "Booking…" : isLoggedIn ? (payOnline ? `Pay ${formatINR(dueNow)}` : "Confirm") : "Log in to confirm"}
              </Button>
            ) : (
              slot && (
                <Button size="lg" variant="outline" className="shrink-0" onClick={() => setStep("confirm")}>
                  Continue
                </Button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StaffTile({
  label,
  sub,
  color,
  icon,
  selected,
  onClick,
}: {
  label: string;
  sub: string;
  color?: string;
  icon?: React.ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex min-w-0 flex-col items-center rounded-2xl border p-4 text-center hover:border-neutral-400 sm:p-5",
        selected ? "border-brand-600 ring-2 ring-brand-100" : "border-neutral-200",
      )}
    >
      {selected && <Check className="absolute right-3 top-3 h-4 w-4 text-brand-600" />}
      <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-xl font-bold text-white" style={color ? { background: color } : undefined}>
        {icon ?? label[0]}
      </div>
      <p className="mt-3 w-full truncate font-semibold">{label}</p>
      <p className="text-xs text-neutral-500">{sub}</p>
    </button>
  );
}
