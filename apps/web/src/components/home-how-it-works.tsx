"use client";

import { Check, Search, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { PhoneFrame } from "./phone-mockup";
import { cn } from "./ui";

type Tab = "customers" | "salons";
const TABS: Tab[] = ["customers", "salons"];
const STEPS = 4;
const STEP_MS = 3400;

const img = (name: string) => `/images/services/${name}.webp`;

/** Tabs (customers / salon owners) with four steps each. The phone plays the matching screen; clicking a step jumps to it. */
export function HomeHowItWorks() {
  const { t } = useI18n();
  const id = useId();
  const [tab, setTab] = useState<Tab>("customers");
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Advance automatically unless the visitor prefers reduced motion or is interacting with the steps.
  useEffect(() => {
    if (reduced || paused) return;
    const timer = setTimeout(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearTimeout(timer);
  }, [reduced, paused, step, tab]);

  const steps = (["1", "2", "3", "4"] as const).map((n) => ({ title: t(`home.how2.${tab}.${n}.title`), text: t(`home.how2.${tab}.${n}.text`) }));

  function selectTab(k: Tab) {
    setTab(k);
    setStep(0);
  }
  function onKey(e: React.KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
    if (next == null) return;
    e.preventDefault();
    selectTab(TABS[next]);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-14" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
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
              onClick={() => selectTab(k)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn("rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", tab === k ? "bg-brand-600 text-white shadow-sm" : "text-neutral-600 hover:text-neutral-900")}
            >
              {t(`home.how2.tab.${k}`)}
            </button>
          ))}
        </div>

        <ol id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="mt-6 space-y-3">
          {steps.map((s, i) => {
            const active = i === step;
            return (
              <li key={`${tab}-${i}`}>
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-current={active ? "step" : undefined}
                  className={cn("relative block w-full overflow-hidden rounded-2xl p-4 text-left ring-1 transition-all sm:p-5", active ? "bg-white shadow-lg shadow-brand-900/5 ring-brand-300" : "bg-white/60 ring-neutral-200/70 hover:bg-white")}
                >
                  <span className="flex items-start gap-4">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors", active ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700")} aria-hidden>
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-semibold text-neutral-950">{s.title}</span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-neutral-600">{s.text}</span>
                    </span>
                  </span>
                  {active && !reduced && !paused && <span key={`${tab}-${step}`} className="anim-progress absolute inset-x-0 bottom-0 h-0.5 bg-brand-500" style={{ ["--dur" as string]: `${STEP_MS}ms` }} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-col items-center">
        <PhoneFrame>{tab === "customers" ? <CustomerScreen step={step} /> : <OwnerScreen step={step} />}</PhoneFrame>
        <p className="mt-4 text-xs text-neutral-500">{t("home.phone.example")}</p>
      </div>
    </div>
  );
}

/** Delay helper for staggered entrances. */
const d = (s: number) => ({ ["--d" as string]: `${s}s` });

function Screen({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div key={k} className="flex h-full flex-col">
      {children}
    </div>
  );
}

function Thumb({ name, className = "h-12 w-12", style }: { name: string; className?: string; style?: React.CSSProperties }) {
  return <Image src={img(name)} alt="" width={96} height={96} style={style} className={cn("shrink-0 rounded-xl object-cover", className)} />;
}

function CustomerScreen({ step }: { step: number }) {
  const { t } = useI18n();

  if (step === 0) {
    return (
      <Screen k="c0">
        <p className="anim-in text-base font-bold">{t("home.phone.search")}</p>
        <div className="anim-in mt-3 flex items-center gap-2 rounded-full bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-700" style={d(0.1)}>
          <Search className="h-4 w-4 text-neutral-400" /> {t("home.phone.searchText")}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {(["haircut", "facial", "nail", "massage"] as const).map((n, i) => (
            <div key={n} className="anim-in text-center" style={d(0.25 + i * 0.1)}>
              <Thumb name={n} className="mx-auto h-12 w-12 rounded-full" />
              <span className="mt-1 block truncate text-[10px] text-neutral-600">{t(`category.${n === "haircut" ? "Haircut" : n === "facial" ? "Facial" : n === "nail" ? "Nail" : "Massage"}` as "category.Haircut")}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-2.5">
          {(["facial", "haircut"] as const).map((n, i) => (
            <div key={n} className="anim-in flex items-center gap-3 rounded-2xl p-2 ring-1 ring-neutral-200" style={d(0.7 + i * 0.15)}>
              <Thumb name={n} className="h-14 w-14" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{t(n === "facial" ? "category.Facial" : "category.Haircut")}</p>
                <p className="text-xs text-neutral-500">{t("home.phone.nearYou")}</p>
              </div>
            </div>
          ))}
        </div>
      </Screen>
    );
  }

  if (step === 1) {
    return (
      <Screen k="c1">
        <p className="anim-in text-base font-bold">{t("home.phone.compare")}</p>
        <div className="anim-in mt-3 overflow-hidden rounded-2xl ring-1 ring-neutral-200" style={d(0.1)}>
          <Image src="/images/home/interior.webp" alt="" width={400} height={240} className="h-28 w-full object-cover" />
          <div className="p-3">
            <p className="text-sm font-semibold">{t("category.Facial")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(["prices", "photos", "reviews"] as const).map((k, i) => (
                <span key={k} className="anim-in inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700" style={d(0.5 + i * 0.15)}>
                  {k === "reviews" && <Star className="h-3 w-3 fill-current" />}
                  {t(`home.phone.${k}`)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(["facial", "massage", "bridal"] as const).map((n, i) => (
            <Thumb key={n} name={n} className="anim-in h-20 w-full" style={d(0.5 + i * 0.1)} />
          ))}
        </div>
        <div className="anim-select mt-auto rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white" style={d(1.2)}>
          {t("home.phone.next")}
        </div>
      </Screen>
    );
  }

  if (step === 2) {
    return (
      <Screen k="c2">
        <p className="anim-in text-base font-bold">{t("home.phone.pickTime")}</p>
        <div className="mt-3 flex gap-1.5">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
            <span key={i} className={cn("anim-in grid h-10 flex-1 place-items-center rounded-lg text-xs font-semibold", i === 4 ? "anim-select bg-brand-600 text-white" : "bg-neutral-100 text-neutral-600")} style={{ ...d(0.05 * i), ...(i === 4 ? d(0.7) : {}) }}>
              {day}
            </span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {["10:00 AM", "11:30 AM", "4:30 PM", "6:00 PM"].map((s, i) => (
            <span key={s} className={cn("anim-in rounded-xl py-3 text-center text-sm font-medium ring-1", i === 2 ? "anim-select bg-brand-50 text-brand-700 ring-brand-300" : "ring-neutral-200")} style={{ ...d(0.35 + i * 0.1), ...(i === 2 ? d(1.4) : {}) }}>
              {s}
            </span>
          ))}
        </div>
        <div className="anim-in mt-4 flex items-center gap-3 rounded-2xl bg-neutral-50 p-2.5" style={d(0.9)}>
          <Thumb name="facial" className="h-11 w-11" />
          <p className="text-sm font-semibold">{t("category.Facial")}</p>
        </div>
        <div className="anim-select mt-auto rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white" style={d(2)}>
          {t("home.phone.confirm")}
        </div>
      </Screen>
    );
  }

  return (
    <Screen k="c3">
      <div className="my-auto text-center">
        <div className="relative mx-auto h-20 w-20">
          <span className="anim-ring absolute inset-0 rounded-full bg-emerald-300" style={d(0.5)} />
          <span className="anim-in relative grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path className="anim-check" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        </div>
        <p className="anim-in mt-4 text-lg font-bold" style={d(0.4)}>
          {t("home.phone.booked")}
        </p>
        <div className="anim-in mx-auto mt-4 flex items-center gap-3 rounded-2xl p-2.5 text-left ring-1 ring-neutral-200" style={d(0.7)}>
          <Thumb name="facial" className="h-12 w-12" />
          <div>
            <p className="text-sm font-semibold">{t("category.Facial")}</p>
            <p className="text-xs text-neutral-500">{t("home.phone.when", { time: "4:30 PM" })}</p>
          </div>
        </div>
        <p className="anim-in mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-xs text-neutral-600" style={d(1)}>
          <Check className="h-3.5 w-3.5 text-emerald-600" /> {t("home.phone.reminder")}
        </p>
      </div>
    </Screen>
  );
}

function OwnerScreen({ step }: { step: number }) {
  const { t } = useI18n();

  if (step === 0) {
    return (
      <Screen k="o0">
        <p className="anim-in text-base font-bold">{t("home.phone.yourSalon")}</p>
        <div className="anim-in mt-3 overflow-hidden rounded-2xl" style={d(0.1)}>
          <Image src="/images/home/business.webp" alt="" width={400} height={240} className="h-28 w-full object-cover" />
        </div>
        <ul className="mt-4 space-y-2.5">
          {(["chkPhotos", "chkServices", "chkTeam"] as const).map((k, i) => (
            <li key={k} className="anim-in flex items-center gap-3 rounded-xl bg-neutral-50 px-3 py-2.5 text-sm" style={d(0.4 + i * 0.35)}>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              {t(`home.phone.${k}`)}
            </li>
          ))}
        </ul>
      </Screen>
    );
  }

  if (step === 1) {
    return (
      <Screen k="o1">
        <p className="anim-in text-base font-bold">{t("home.phone.services")}</p>
        <div className="mt-3 space-y-2.5">
          {(["haircut", "facial", "nail"] as const).map((n, i) => (
            <div key={n} className="anim-in flex items-center gap-3 rounded-2xl p-2 ring-1 ring-neutral-200" style={d(0.1 + i * 0.2)}>
              <Thumb name={n} className="h-12 w-12" />
              <div>
                <p className="text-sm font-semibold">{t(n === "haircut" ? "category.Haircut" : n === "facial" ? "category.Facial" : "category.Nail")}</p>
                <p className="text-xs text-neutral-500">{t("home.phone.min", { n: n === "haircut" ? "45" : n === "facial" ? "60" : "30" })}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="anim-in mt-5 text-sm font-bold" style={d(0.8)}>
          {t("home.phone.team")}
        </p>
        <div className="mt-2 flex -space-x-2">
          {(["barbershop", "hair-colour", "waxing", "bridal"] as const).map((n, i) => (
            <Image key={n} src={img(n)} alt="" width={64} height={64} className="anim-in h-10 w-10 rounded-full object-cover ring-2 ring-white" style={d(1 + i * 0.15)} />
          ))}
        </div>
      </Screen>
    );
  }

  if (step === 2) {
    return (
      <Screen k="o2">
        <p className="text-base font-bold">{t("home.phone.today")}</p>
        <div className="anim-in relative mt-3 rounded-2xl bg-brand-600 p-3 text-white shadow-lg" style={d(0.3)}>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-100">
            <Sparkles className="h-3.5 w-3.5" /> {t("home.phone.newBooking")}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <Thumb name="nail" className="h-11 w-11" />
            <div>
              <p className="text-sm font-semibold">{t("category.Nail")}</p>
              <p className="text-xs text-brand-100">{t("home.phone.when", { time: "4:30 PM" })}</p>
            </div>
          </div>
        </div>
        <div className="mt-4 space-y-2.5">
          {[
            ["10:00", "haircut", "category.Haircut"],
            ["11:30", "facial", "category.Facial"],
            ["4:30", "nail", "category.Nail"],
          ].map(([time, n, k], i) => (
            <div key={time} className={cn("anim-in flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ring-1", i === 2 ? "anim-select bg-brand-50 ring-brand-300" : "ring-neutral-200")} style={{ ...d(0.9 + i * 0.2), ...(i === 2 ? d(1.7) : {}) }}>
              <span className="w-11 text-xs font-semibold text-neutral-500">{time}</span>
              <Thumb name={n} className="h-7 w-7 rounded-lg" />
              <span className="font-medium">{t(k as "category.Haircut")}</span>
            </div>
          ))}
        </div>
      </Screen>
    );
  }

  return (
    <Screen k="o3">
      <p className="anim-in text-base font-bold">{t("home.phone.week")}</p>
      <div className="mt-6 flex h-44 items-end gap-2">
        {[35, 55, 40, 70, 62, 90, 48].map((h, i) => (
          <span key={i} className={cn("anim-grow flex-1 rounded-t-md", i === 5 ? "bg-brand-600" : "bg-brand-200")} style={{ height: `${h}%`, ...d(0.1 + i * 0.08) }} />
        ))}
      </div>
      <div className="mt-2 flex gap-2 text-center text-[10px] text-neutral-400">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
          <span key={i} className="flex-1">
            {day}
          </span>
        ))}
      </div>
      <div className="anim-in mt-auto flex items-center gap-2 rounded-xl bg-neutral-50 p-3 text-sm" style={d(1)}>
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {t("home.phone.reviewsHint")}
      </div>
    </Screen>
  );
}
