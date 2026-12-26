"use client";

import { estimateSavings, formatINR, REMINDER_RECOVERY_RATE, SAVINGS_LIMITS } from "@app/core";
import { useId, useState } from "react";
import { CountUp } from "@/components/count-up";
import { Card } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

type Props = { planPrice: number };

function NumberField({ label, value, onChange, max, suffix }: { label: string; value: string; onChange: (v: string) => void; max: number; suffix?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700">{label}</label>
      <div className="relative mt-1">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-brand-600"
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">{suffix}</span>}
      </div>
    </div>
  );
}

/** "How much will I save" estimate; the maths lives in @app/core so it is tested. */
export function SavingsCalculator({ planPrice }: Props) {
  const { t } = useI18n();
  const [noShows, setNoShows] = useState("40");
  const [ticket, setTicket] = useState("500");
  const [bookings, setBookings] = useState("0");
  const [commission, setCommission] = useState("20");

  const result = estimateSavings({
    noShowsPerMonth: Number(noShows),
    averageTicket: Number(ticket),
    commissionedBookings: Number(bookings),
    commissionPercent: Number(commission),
    planPrice,
  });

  return (
    <section className="mx-auto mt-14 max-w-3xl" aria-labelledby="savings-title">
      <h2 id="savings-title" className="text-center text-2xl font-bold">{t("pricing.calc.title")}</h2>
      <p className="mt-2 text-center text-neutral-600">{t("pricing.calc.subtitle")}</p>
      <Card className="mt-6 grid gap-6 p-5 sm:p-7 md:grid-cols-2">
        <div className="space-y-4">
          <NumberField label={t("pricing.calc.noShows")} value={noShows} onChange={setNoShows} max={SAVINGS_LIMITS.noShows.max} />
          <NumberField label={t("pricing.calc.ticket")} value={ticket} onChange={setTicket} max={SAVINGS_LIMITS.ticket.max} />
          <NumberField label={t("pricing.calc.bookings")} value={bookings} onChange={setBookings} max={SAVINGS_LIMITS.bookings.max} />
          <NumberField label={t("pricing.calc.commission")} value={commission} onChange={setCommission} max={SAVINGS_LIMITS.commission.max} suffix="%" />
        </div>
        <div className="flex flex-col justify-center rounded-2xl bg-brand-50 p-5" aria-live="polite">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-neutral-600">{t("pricing.calc.recovered")}</dt><dd className="font-semibold">{formatINR(result.recoveredFromNoShows)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-neutral-600">{t("pricing.calc.commissionSaved")}</dt><dd className="font-semibold">{formatINR(result.commissionSaved)}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-neutral-600">{t("pricing.calc.total")}</p>
          <p className="text-3xl font-extrabold text-brand-700"><CountUp value={result.totalSaved} format={formatINR} /></p>
          {result.netGain >= 0 ? (
            <p className="mt-1 text-sm font-medium text-emerald-700">{t("pricing.calc.net", { price: formatINR(planPrice) })}: +{formatINR(result.netGain)}</p>
          ) : (
            <p className="mt-1 text-sm text-neutral-600">{t("pricing.calc.netNegative")}</p>
          )}
        </div>
      </Card>
      <p className="mt-3 text-center text-xs text-neutral-500">{t("pricing.calc.note", { percent: Math.round(REMINDER_RECOVERY_RATE * 100) })}</p>
    </section>
  );
}
