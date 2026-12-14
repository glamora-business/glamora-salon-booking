"use client";

import { addDays, formatDay, formatTime, istDateString } from "@app/core";
import type { AvailableSlot } from "@app/core";
import { useState, useTransition } from "react";
import { Alert, Button, cn } from "@/components/ui";
import { Sheet } from "@/components/sheet";
import { useI18n } from "@/i18n/provider";
import { fetchSlots } from "../s/[slug]/book/actions";
import { rescheduleAppointment } from "./actions";

const DAYS = 14;

/** Lets a customer move an upcoming booking to another free slot of the same service. */
export function RescheduleButton({ id, businessId, serviceId }: { id: string; businessId: string; serviceId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailableSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoad] = useTransition();
  const [saving, startSave] = useTransition();
  const today = istDateString();
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, i));

  function pickDay(d: string) {
    setDate(d);
    setSlots(null);
    setError(null);
    startLoad(async () => {
      try {
        const all = await fetchSlots(businessId, serviceId, d, null);
        // One button per time, even when several professionals are free then.
        const seen = new Set<string>();
        setSlots(all.filter((s) => (seen.has(s.slot_start) ? false : (seen.add(s.slot_start), true))));
      } catch {
        setSlots([]);
        setError(t("reschedule.error"));
      }
    });
  }

  function confirm(slotStart: string) {
    setError(null);
    startSave(async () => {
      const res = await rescheduleAppointment(id, slotStart);
      if (res?.error) setError(res.error);
      else setOpen(false);
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {t("reschedule.button")}
      </Button>
      {open && (
        <Sheet title={t("reschedule.title")} onClose={() => setOpen(false)}>
          <p className="text-sm text-neutral-600">{t("reschedule.hint")}</p>
          <div className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t("reschedule.pickDay")}>
            {days.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => pickDay(d)}
                aria-pressed={date === d}
                className={cn(
                  "shrink-0 rounded-xl border px-3 py-2 text-sm font-medium",
                  date === d ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-neutral-300",
                )}
              >
                {formatDay(d, { weekday: "short", day: "numeric", month: "short" })}
              </button>
            ))}
          </div>
          <div className="mt-4 min-h-24" aria-live="polite">
            {loading && <p className="text-sm text-neutral-500">{t("reschedule.loading")}</p>}
            {!loading && slots && slots.length === 0 && !error && <p className="text-sm text-neutral-500">{t("reschedule.none")}</p>}
            {!loading && slots && slots.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((s) => (
                  <button
                    key={s.slot_start}
                    type="button"
                    disabled={saving}
                    onClick={() => confirm(s.slot_start)}
                    className="rounded-lg border border-neutral-200 px-2 py-2 text-sm font-medium hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
                  >
                    {formatTime(s.slot_start)}
                  </button>
                ))}
              </div>
            )}
            {error && <Alert>{error}</Alert>}
          </div>
        </Sheet>
      )}
    </>
  );
}
