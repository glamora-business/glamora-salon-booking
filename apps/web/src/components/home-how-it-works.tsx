"use client";

import { CalendarCheck, Check, Sparkles, Star } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { PhoneFrame } from "./phone-mockup";
import { cn } from "./ui";

type Tab = "customers" | "salons";
const TABS: Tab[] = ["customers", "salons"];
const SCREENS = 3;

/** Tabs (customers / salon owners) with four steps each, next to a phone that plays through that flow. */
export function HomeHowItWorks() {
  const { t } = useI18n();
  const id = useId();
  const [tab, setTab] = useState<Tab>("customers");
  const [screen, setScreen] = useState(0);
  const [reduced, setReduced] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Advance the phone screens; stopped for people who asked for less motion (they see the final screen).
  useEffect(() => {
    if (reduced) {
      setScreen(SCREENS - 1);
      return;
    }
    const timer = setInterval(() => setScreen((s) => (s + 1) % SCREENS), 3200);
    return () => clearInterval(timer);
  }, [reduced, tab]);

  const steps = (["1", "2", "3", "4"] as const).map((n) => ({ title: t(`home.how2.${tab}.${n}.title`), text: t(`home.how2.${tab}.${n}.text`) }));

  function onKey(e: React.KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
    if (next == null) return;
    e.preventDefault();
    setTab(TABS[next]);
    setScreen(0);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
      <div className="min-w-0">
        <div role="tablist" aria-label={t("home.how.title")} className="inline-flex rounded-full bg-white p-1 ring-1 ring-neutral-200">
          {TABS.map((k, i) => (
            <button
              key={k}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`${id}-tab-${k}`}
              aria-selected={tab === k}
              aria-controls={`${id}-panel`}
              tabIndex={tab === k ? 0 : -1}
              onClick={() => {
                setTab(k);
                setScreen(0);
              }}
              onKeyDown={(e) => onKey(e, i)}
              className={cn("rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", tab === k ? "bg-brand-600 text-white shadow-sm" : "text-neutral-600 hover:text-neutral-900")}
            >
              {t(`home.how2.tab.${k}`)}
            </button>
          ))}
        </div>

        <ol id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="mt-6 grid gap-4 sm:grid-cols-2">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl bg-white p-5 ring-1 ring-neutral-200/70">
              <span className="text-sm font-bold text-brand-600" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold text-neutral-950">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col items-center">
        <PhoneFrame>{tab === "customers" ? <CustomerScreens screen={screen} /> : <OwnerScreens screen={screen} />}</PhoneFrame>
        <div className="mt-4 flex items-center gap-2" aria-hidden>
          {Array.from({ length: SCREENS }).map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-all", i === screen ? "w-6 bg-brand-600" : "w-1.5 bg-neutral-300")} />
          ))}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{t("home.phone.example")}</p>
      </div>
    </div>
  );
}

function Fade({ children, k }: { children: React.ReactNode; k: string }) {
  return (
    <div key={k} className="flex h-full flex-col motion-safe:animate-[fade-in_0.35s_ease-out]">
      {children}
    </div>
  );
}

function CustomerScreens({ screen }: { screen: number }) {
  const { t } = useI18n();
  if (screen === 0) {
    return (
      <Fade k="c0">
        <p className="text-base font-bold">{t("home.phone.chooseService")}</p>
        <div className="mt-4 space-y-2.5">
          {[
            ["category.Haircut", "45", true],
            ["category.Facial", "60", false],
            ["category.Nail", "30", false],
            ["category.Massage", "60", false],
          ].map(([k, min, on]) => (
            <div key={String(k)} className={cn("flex items-center justify-between rounded-xl px-3.5 py-3 text-sm ring-1", on ? "bg-brand-50 ring-brand-300" : "bg-white ring-neutral-200")}>
              <span className="font-medium">{t(String(k) as "category.Haircut")}</span>
              <span className="text-xs text-neutral-500">{t("home.phone.min", { n: String(min) })}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white">{t("home.phone.next")}</div>
      </Fade>
    );
  }
  if (screen === 1) {
    return (
      <Fade k="c1">
        <p className="text-base font-bold">{t("home.phone.pickTime")}</p>
        <div className="mt-4 flex gap-1.5">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className={cn("grid h-10 flex-1 place-items-center rounded-lg text-xs font-semibold", i === 4 ? "bg-brand-600 text-white" : "bg-neutral-100 text-neutral-600")}>
              {d}
            </span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {["10:00 AM", "11:30 AM", "4:30 PM", "6:00 PM"].map((s, i) => (
            <span key={s} className={cn("rounded-xl py-2.5 text-center text-sm font-medium ring-1", i === 2 ? "bg-brand-50 text-brand-700 ring-brand-300" : "ring-neutral-200")}>
              {s}
            </span>
          ))}
        </div>
        <div className="mt-auto rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white">{t("home.phone.confirm")}</div>
      </Fade>
    );
  }
  return (
    <Fade k="c2">
      <div className="my-auto text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <Check className="h-8 w-8" strokeWidth={3} />
        </span>
        <p className="mt-4 text-lg font-bold">{t("home.phone.booked")}</p>
        <p className="mt-1 text-sm text-neutral-600">{t("home.phone.bookedDetail", { service: t("category.Facial"), time: "4:30 PM" })}</p>
        <p className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-xs text-neutral-600">
          <CalendarCheck className="h-3.5 w-3.5" /> {t("home.phone.reminder")}
        </p>
      </div>
    </Fade>
  );
}

function OwnerScreens({ screen }: { screen: number }) {
  const { t } = useI18n();
  if (screen === 0) {
    return (
      <Fade k="o0">
        <p className="text-base font-bold">{t("home.phone.today")}</p>
        <div className="mt-4 space-y-2.5">
          {[
            ["10:00", "category.Haircut", false],
            ["11:30", "category.Facial", false],
            ["4:30", "category.Nail", true],
          ].map(([time, k, fresh]) => (
            <div key={String(time)} className={cn("flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm ring-1", fresh ? "bg-brand-50 ring-brand-300" : "ring-neutral-200")}>
              <span className="w-11 text-xs font-semibold text-neutral-500">{time}</span>
              <span className="font-medium">{t(String(k) as "category.Haircut")}</span>
              {fresh && <span className="ml-auto rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-semibold text-white">{t("home.phone.new")}</span>}
            </div>
          ))}
        </div>
      </Fade>
    );
  }
  if (screen === 1) {
    return (
      <Fade k="o1">
        <div className="my-auto rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
            <Sparkles className="h-3.5 w-3.5" /> {t("home.phone.newBooking")}
          </p>
          <p className="mt-2 text-sm font-semibold">{t("category.Nail")}</p>
          <p className="text-sm text-neutral-600">{t("home.phone.today")} · 4:30 PM</p>
        </div>
      </Fade>
    );
  }
  return (
    <Fade k="o2">
      <p className="text-base font-bold">{t("home.phone.week")}</p>
      <div className="mt-6 flex h-44 items-end gap-2">
        {[35, 55, 40, 70, 62, 90, 48].map((h, i) => (
          <span key={i} className={cn("flex-1 rounded-t-md", i === 5 ? "bg-brand-600" : "bg-brand-200")} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-xl bg-neutral-50 p-3 text-sm">
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {t("home.phone.reviewsHint")}
      </div>
    </Fade>
  );
}

