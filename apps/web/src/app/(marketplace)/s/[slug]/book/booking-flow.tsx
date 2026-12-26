"use client";

import {
  addDays,
  combineServices,
  formatDateTime,
  formatDay,
  formatDuration,
  formatINR,
  formatTime,
  istDateString,
  MAX_SERVICES_PER_BOOKING,
  parseServiceIds,
  toggleService,
  type AvailableSlot,
  type Service,
  type ServiceCategory,
  type Staff,
} from "@app/core";
import { WaitlistPrompt } from "./waitlist-prompt";
import { ArrowLeft, Check, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { SalonCover } from "@/components/salon-card";
import { useI18n } from "@/i18n/provider";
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
  /** The customer's Glamora credit, and their session packages that could pay for a booking here. */
  credit?: number;
  packages?: { id: string; name: string; service_id: string; left: number }[];
  initial: { service?: string; staff?: string; date?: string; time?: string };
}) {
  const { business, services, categories, staff, staffServices, payment, isLoggedIn, initial } = props;
  const credit = props.credit ?? 0;
  const packages = props.packages ?? [];
  const router = useRouter();
  const { t } = useI18n();
  const today = istDateString();

  const [serviceIds, setServiceIds] = useState<string[]>(() => parseServiceIds(initial.service, MAX_SERVICES_PER_BOOKING));
  const serviceId = serviceIds[0] ?? null;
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
  const [useCredit, setUseCredit] = useState(false);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selected = serviceIds.map((id) => services.find((s) => s.id === id)).filter((s): s is Service => Boolean(s));
  const combo = combineServices(selected);
  // One line for the summary: the single service as it is, or the combination of several.
  const service = selected.length ? { id: selected[0].id, name: combo.name, price: combo.price, duration_min: combo.duration_min } : null;
  const eligibleStaff = useMemo(
    () => staff.filter((m) => serviceIds.every((id) => staffServices.some((x) => x.staff_id === m.id && x.service_id === id))),
    [staff, staffServices, serviceIds],
  );
  const chosenStaff = staff.find((m) => m.id === (slot?.staff_id || staffId));

  useEffect(() => {
    if (step !== "time" || !serviceIds.length) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetchSlots(business.id, serviceIds, date, staffId)
      .then((s) => !cancelled && setSlots(s))
      .catch(() => !cancelled && setSlots([]))
      .finally(() => !cancelled && setLoadingSlots(false));
    return () => {
      cancelled = true;
    };
  }, [step, serviceIds, staffId, date, business.id]);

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
    if (!(step === "confirm" && isLoggedIn && serviceId) || serviceIds.length > 1) return;
    let cancelled = false;
    previewPromo(business.id, serviceId, "").then((r) => {
      if (!cancelled && r.ok && r.discount > 0) setPromo({ code: null, discount: r.discount });
    });
    return () => {
      cancelled = true;
    };
  }, [step, isLoggedIn, serviceId, serviceIds.length, business.id]);

  async function applyPromo() {
    if (!service || !promoInput.trim()) return;
    setPromoError(null);
    const r = await previewPromo(business.id, service.id, promoInput);
    if (r.ok) setPromo({ code: r.code, discount: r.discount });
    else setPromoError(r.error);
  }

  // A package session is for one service of this salon; credit and a package are not combined.
  const matchingPackages = serviceIds.length === 1 && serviceId ? packages.filter((p) => p.service_id === serviceId) : [];
  const chosenPackage = matchingPackages.find((p) => p.id === packageId) ?? null;
  // A package session pays the full price, so a promo is not used with it.
  const discount = serviceIds.length > 1 || chosenPackage ? 0 : (promo?.discount ?? 0);
  const total = service ? Math.max(0, service.price - discount) : 0;

  // Estimate only: the server recomputes the amount from the stored price and the salon's settings.
  const dueBase = payment ? (payment.mode === "full" ? total : Math.round(total * payment.depositPercent) / 100) : 0;
  const payOnline = dueBase >= 1;
  const creditUsed = chosenPackage || !useCredit ? 0 : Math.min(credit, total);
  const dueNow = chosenPackage ? 0 : Math.max(dueBase - creditUsed, 0);
  const showPay = payOnline && dueNow >= 1;
  const toPay = chosenPackage ? 0 : Math.max(total - creditUsed, 0);
  const actionLabel = showPay ? t("book.payConfirm", { amount: formatINR(dueNow) }) : t("book.confirm");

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
      const qs = new URLSearchParams({ service: serviceIds.join(","), staff: slot.staff_id || "any", date, time: slot.slot_start });
      router.push(`/login?next=${encodeURIComponent(`/s/${business.slug}/book?${qs}`)}`);
      return;
    }
    setError(null);
    startTransition(async () => {
      if (payOnline) {
        const res = await startPaidBooking({
          businessId: business.id,
          serviceId: service.id,
          serviceIds: serviceIds.length > 1 ? serviceIds : undefined,
          staffId: slot.staff_id || staffId,
          startsAt: slot.slot_start,
          notes,
          couponCode: serviceIds.length > 1 ? null : (promo?.code ?? null),
          useCredit: !chosenPackage && useCredit,
          packagePurchaseId: chosenPackage?.id ?? null,
        });
        if (!res.ok) return setError(res.error);
        if (!res.payment) return router.push(`/account?booked=${res.id}`);
        return runCheckout(res.payment);
      }
      const res = await confirmBooking({
        businessId: business.id,
        serviceId: service.id,
        serviceIds: serviceIds.length > 1 ? serviceIds : undefined,
        staffId: slot.staff_id || staffId,
        startsAt: slot.slot_start,
        notes,
        couponCode: serviceIds.length > 1 ? null : (promo?.code ?? null),
        useCredit: !chosenPackage && useCredit,
        packagePurchaseId: chosenPackage?.id ?? null,
      });
      if (res.ok) router.push(`/account?booked=${res.id}`);
      else setError(res.error);
    });
  }

  const back: Record<Step, Step | null> = { service: null, staff: "service", time: "staff", confirm: "time" };
  const titles: Record<Step, string> = {
    service: t("book.step.service"),
    staff: t("book.step.staff"),
    time: t("book.step.time"),
    confirm: t("book.step.confirm"),
  };
  const stepNumber = ["service", "staff", "time", "confirm"].indexOf(step) + 1;

  return (
    <div className={cn("mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1fr_360px] lg:px-8 lg:pb-8", service && "pb-28")}>
      <div className="min-w-0">
        <div className="mb-5 flex items-center gap-3 sm:mb-6">
          {back[step] ? (
            <button onClick={() => setStep(back[step]!)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neutral-200 hover:bg-neutral-50" aria-label={t("book.back")}>
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link href={`/s/${business.slug}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-neutral-200 hover:bg-neutral-50" aria-label={t("book.backToSalon")}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{t("book.stepOf", { n: stepNumber, total: 4 })}</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{titles[step]}</h1>
          </div>
        </div>
        <ol className="mb-7 flex items-start" aria-label={titles[step]}>
          {(["service", "staff", "time", "confirm"] as const).map((s, i) => {
            const n = i + 1;
            const done = n < stepNumber;
            const current = n === stepNumber;
            return (
              <li key={s} aria-current={current ? "step" : undefined} className="relative flex flex-1 flex-col items-center text-center">
                {i > 0 && <span className={cn("absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2", n <= stepNumber ? "bg-brand-600" : "bg-neutral-200")} aria-hidden />}
                <span
                  className={cn(
                    "relative z-10 grid h-8 w-8 place-items-center rounded-full text-sm font-bold transition-colors",
                    done || current ? "bg-brand-600 text-white" : "border-2 border-neutral-200 bg-white text-neutral-400",
                    current && "ring-4 ring-brand-100",
                  )}
                >
                  {done ? <Check className="h-4 w-4" aria-hidden /> : n}
                </span>
                <span className={cn("mt-2 text-xs font-semibold sm:text-sm", current ? "text-brand-700" : done ? "text-neutral-800" : "text-neutral-400")}>{t(`book.short.${s}`)}</span>
              </li>
            );
          })}
        </ol>

        {step === "service" && (
          <div className="step-in space-y-8">
            {groups.map((g) => (
              <div key={g.name}>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">{g.name}</h2>
                <div className="space-y-3">
                  {g.items.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={serviceIds.includes(s.id)}
                      onClick={() => {
                        setStaffId(null);
                        setSlot(null);
                        setServiceIds((ids) => toggleService(ids, s.id));
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-sm",
                        serviceIds.includes(s.id) ? "border-brand-600 ring-2 ring-brand-100" : "border-neutral-200",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-sm text-neutral-500">{formatDuration(s.duration_min)}</p>
                        <p className="mt-1 text-sm font-semibold">{formatINR(s.price)}</p>
                      </div>
                      <span className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold", serviceIds.includes(s.id) ? "border-brand-600 bg-brand-600 text-white" : "border-brand-200 bg-brand-50 text-brand-700")}>
                        {serviceIds.includes(s.id) ? t("book.added") : t("book.select")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="hidden lg:block">
              <p className="mb-2 text-sm text-neutral-500">{t("book.multiHint", { max: MAX_SERVICES_PER_BOOKING })}</p>
              <Button size="lg" disabled={!serviceIds.length} onClick={() => setStep("staff")}>
                {t("book.continue")}
              </Button>
            </div>
          </div>
        )}

        {step === "staff" && (
          <div className="step-in grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            <StaffTile
              label={t("book.anyPro")}
              sub={t("book.anyProSub")}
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
          <div className="step-in">
            <div className="no-scrollbar scroll-snap-x -mx-4 flex scroll-px-4 gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
              {Array.from({ length: 21 }, (_, i) => addDays(today, i)).map((d) => (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={cn(
                    "flex w-16 shrink-0 flex-col items-center rounded-2xl border py-3 text-sm",
                    d === date ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/20" : "border-neutral-200 bg-white hover:border-brand-300",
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
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5" role="status" aria-label={t("book.checking")}>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="h-11 animate-pulse rounded-xl bg-neutral-200/70" />
                  ))}
                </div>
              ) : uniqueSlots.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="font-semibold">{t("book.noSlots", { date: formatDay(date, { weekday: "long", day: "numeric", month: "long" }) })}</p>
                  <p className="mt-1 text-sm text-neutral-500">{staffId ? t("book.tryOtherPro") : t("book.tryOtherDate")}</p>
                  <Button variant="outline" className="mt-4" onClick={() => setDate(addDays(date, 1))}>
                    {t("book.nextDay")}
                  </Button>
                  {serviceId && serviceIds.length === 1 && (
                    <WaitlistPrompt
                      businessId={business.id}
                      serviceId={serviceId}
                      date={date}
                      isLoggedIn={isLoggedIn}
                      loginNext={`/s/${business.slug}/book?service=${serviceId}&date=${date}`}
                    />
                  )}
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
                      className="rounded-xl border border-neutral-200 bg-white py-3 text-sm font-semibold transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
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
          <div className="step-in space-y-4">
            {isLoggedIn && serviceIds.length === 1 && (
              <div>
                <label htmlFor="promo" className="mb-1.5 block text-sm font-medium">
                  {t("book.promo")}
                </label>
                <div className="flex gap-2">
                  <Input
                    id="promo"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder={t("book.promoPlaceholder")}
                    maxLength={20}
                    autoComplete="off"
                    className="uppercase"
                  />
                  <Button type="button" variant="outline" onClick={applyPromo} disabled={!promoInput.trim()}>
                    {t("book.apply")}
                  </Button>
                </div>
                {promoError && <p className="mt-1.5 text-sm text-red-600" role="alert">{promoError}</p>}
                {promo && (
                  <p className="mt-1.5 text-sm font-medium text-emerald-700" role="status">
                    {promo.code ? t("book.codeApplied", { code: promo.code }) : t("book.offerApplied")}: {t("book.youSave", { amount: formatINR(promo.discount) })}
                  </p>
                )}
              </div>
            )}
            {isLoggedIn && matchingPackages.length > 0 && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4"
                  checked={Boolean(chosenPackage)}
                  onChange={(e) => setPackageId(e.target.checked ? matchingPackages[0].id : null)}
                />
                <span>{t("book.usePackage", { name: matchingPackages[0].name, n: matchingPackages[0].left })}</span>
              </label>
            )}
            {isLoggedIn && credit > 0 && !chosenPackage && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4" checked={useCredit} onChange={(e) => setUseCredit(e.target.checked)} />
                <span>{t("book.useCredit", { amount: formatINR(credit) })}</span>
              </label>
            )}
            <Textarea placeholder={t("book.notes")} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
            <p className="text-sm text-neutral-500">
              {showPay
                ? payment?.mode === "full"
                  ? t("book.payFull", { amount: formatINR(dueNow) })
                  : t("book.payDeposit", { percent: payment?.depositPercent ?? 0, amount: formatINR(dueNow), rest: formatINR(Math.max(toPay - dueNow, 0)) })
                : chosenPackage
                  ? t("book.packageCovers")
                  : t("book.payAtVenue")}{" "}
              {showPay ? t("book.cancelPolicyRefund") : t("book.cancelPolicy")}
              {showPay ? ` ${t("book.holdNote")}` : ""}
            </p>
            {error && <Alert>{error}</Alert>}
          </div>
        )}
      </div>

      <aside className={cn("lg:sticky lg:top-24 lg:block lg:self-start", step !== "confirm" && "hidden")}>
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-neutral-200 p-4">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <SalonCover name={business.name} url={business.cover_url} sizes="56px" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{business.name}</p>
              <p className="text-sm text-neutral-500">{[business.area, business.city].filter(Boolean).join(", ")}</p>
            </div>
          </div>
          <div className="space-y-3 p-4 text-sm">
            {service && selected.length > 1 ? (
              <div className="space-y-2">
                {selected.map((s) => (
                  <div key={s.id} className="flex justify-between gap-4">
                    <p className="font-semibold">{s.name}</p>
                    <p className="font-semibold">{formatINR(s.price)}</p>
                  </div>
                ))}
                <p className="text-neutral-500">
                  {t("book.totalTime", { time: formatDuration(service.duration_min) })}
                  {chosenStaff && ` ${t("book.with", { name: chosenStaff.name })}`}
                </p>
              </div>
            ) : service ? (
              <div className="flex justify-between gap-4">
                <div>
                  <p className="font-semibold">{service.name}</p>
                  <p className="text-neutral-500">
                    {formatDuration(service.duration_min)}
                    {chosenStaff && ` ${t("book.with", { name: chosenStaff.name })}`}
                  </p>
                </div>
                <p className="font-semibold">{formatINR(service.price)}</p>
              </div>
            ) : (
              <p className="text-neutral-500">{t("book.noService")}</p>
            )}
            {slot && <p className="text-neutral-700">{formatDateTime(slot.slot_start)}</p>}
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t("book.discount")}</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
            {creditUsed > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t("book.creditApplied")}</span>
                <span>-{formatINR(creditUsed)}</span>
              </div>
            )}
            {chosenPackage && (
              <div className="flex justify-between text-emerald-700">
                <span>{t("book.packageCovers")}</span>
                <span>-{formatINR(total)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-200 pt-3 font-bold">
              <span>{t("book.total")}</span>
              <span>{service ? formatINR(total) : "—"}</span>
            </div>
            {(creditUsed > 0 || chosenPackage) && (
              <div className="flex justify-between font-semibold">
                <span>{t("book.toPay")}</span>
                <span>{formatINR(toPay)}</span>
              </div>
            )}
          </div>
          {step === "confirm" && (
            <div className="hidden p-4 pt-0 lg:block">
              <Button size="lg" className="w-full" onClick={onConfirm} disabled={pending}>
                {pending ? t("book.booking") : isLoggedIn ? actionLabel : t("book.loginToConfirm")}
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
                {selected.length > 1 ? t("book.servicesCount", { n: selected.length }) : service.name} · {formatDuration(service.duration_min)}
              </p>
            </div>
            {step === "service" ? (
              <Button size="lg" className="shrink-0" onClick={() => setStep("staff")}>
                {t("book.continue")}
              </Button>
            ) : step === "confirm" ? (
              <Button size="lg" className="shrink-0" onClick={onConfirm} disabled={pending}>
                {pending ? t("book.booking") : isLoggedIn ? (showPay ? t("book.pay", { amount: formatINR(dueNow) }) : t("book.confirmShort")) : t("book.loginToConfirm")}
              </Button>
            ) : (
              slot && (
                <Button size="lg" variant="outline" className="shrink-0" onClick={() => setStep("confirm")}>
                  {t("book.continue")}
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
        "relative flex min-w-0 flex-col items-center rounded-2xl border bg-white p-4 text-center transition hover:border-brand-300 hover:shadow-sm sm:p-5",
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
