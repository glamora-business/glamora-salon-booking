"use client";

import { REWARDS_ENABLED } from "@app/core";
import { Bell, CalendarPlus, Check, Gift, MapPin, Megaphone, Pause, Play, Search, SkipBack, SkipForward, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { PhoneFrame } from "./phone-mockup";
import { cn } from "./ui";

const SCENE_MS = 2600;
const img = (name: string) => `/images/services/${name}.webp`;
const d = (s: number) => ({ ["--d" as string]: `${s}s` }) as React.CSSProperties;

type Tr = ReturnType<typeof useI18n>["t"];

function Thumb({ name, className = "h-12 w-12", style }: { name: string; className?: string; style?: React.CSSProperties }) {
  return <Image src={name.startsWith("/") ? name : img(name)} alt="" width={96} height={96} style={style} className={cn("shrink-0 rounded-xl object-cover", className)} />;
}
function Title({ children }: { children: React.ReactNode }) {
  return <p className="text-base font-bold text-neutral-900">{children}</p>;
}
function Row({ photo, title, sub, delay, active }: { photo: string; title: string; sub: string; delay: number; active?: boolean }) {
  return (
    <div className={cn("anim-in flex items-center gap-3 rounded-2xl p-2 ring-1", active ? "bg-brand-50 ring-brand-300" : "bg-white ring-neutral-200")} style={d(delay)}>
      <Thumb name={photo} className="h-11 w-11" />
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-neutral-900">{title}</p>
        <p className="truncate text-[10px] text-neutral-500">{sub}</p>
      </div>
    </div>
  );
}
function Pill({ children, on, delay }: { children: React.ReactNode; on?: boolean; delay: number }) {
  return (
    <span className={cn("anim-in rounded-full px-2.5 py-1 text-[10px] font-semibold", on ? "bg-brand-600 text-white" : "bg-neutral-100 text-neutral-700")} style={d(delay)}>
      {children}
    </span>
  );
}
function Btn({ children, delay = 0.6, tone = "brand" }: { children: React.ReactNode; delay?: number; tone?: "brand" | "ghost" }) {
  return (
    <div className={cn("anim-in rounded-full px-3 py-2 text-center text-xs font-bold", tone === "brand" ? "bg-brand-600 text-white" : "text-brand-700 ring-1 ring-brand-300")} style={d(delay)}>
      {children}
    </div>
  );
}

const SCENES = ["search", "near", "salon", "book", "done", "change", "rewards", "guide", "calendar", "team", "offers", "reports"] as const;
const VISIBLE_SCENES = SCENES.filter((s) => REWARDS_ENABLED || s !== "rewards");
type Scene = (typeof SCENES)[number];
const SALON_SCENES = new Set<Scene>(["calendar", "team", "offers", "reports"]);

function Screen({ scene, t }: { scene: Scene; t: Tr }) {
  switch (scene) {
    case "search":
      return (
        <div className="space-y-3">
          <Title>Glamora</Title>
          <div className="anim-in flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-2 text-xs text-neutral-700">
            <Search className="h-3.5 w-3.5" aria-hidden /> Facial
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Pill delay={0.2} on>{t("tour.chipNear")}</Pill>
            <Pill delay={0.3}>{t("tour.chipTop")}</Pill>
            <Pill delay={0.4}>{t("tour.chipPrice")}</Pill>
          </div>
          <Row photo="facial" title="Glow Studio" sub={`4.8 ★ · ${t("tour.away", { km: "1.2" })}`} delay={0.5} active />
          <Row photo="haircut" title="Urban Cuts" sub={`4.6 ★ · ${t("tour.away", { km: "2.4" })}`} delay={0.65} />
          <Row photo="massage" title="Calm Spa" sub={`4.7 ★ · ${t("tour.away", { km: "3.1" })}`} delay={0.8} />
          <Row photo="nail" title="Nail Lab" sub={`4.5 ★ · ${t("tour.away", { km: "3.8" })}`} delay={0.95} />
        </div>
      );
    case "near":
      return (
        <div className="space-y-3">
          <Title>{t("tour.mapTitle")}</Title>
          <div className="relative h-52 overflow-hidden rounded-2xl bg-brand-50 ring-1 ring-brand-100">
            <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(#e9d5ee_1px,transparent_1px),linear-gradient(90deg,#e9d5ee_1px,transparent_1px)] [background-size:28px_28px]" />
            <div className="absolute left-0 top-24 h-3 w-full -rotate-12 bg-white/80" />
            <div className="absolute left-16 top-0 h-full w-3 rotate-12 bg-white/80" />
            {[
              { l: "22%", t: "28%", s: 0.3 },
              { l: "60%", t: "20%", s: 0.5 },
              { l: "46%", t: "58%", s: 0.7 },
              { l: "74%", t: "66%", s: 0.9 },
            ].map((p) => (
              <MapPin key={p.l} className="anim-in absolute h-6 w-6 -translate-x-1/2 -translate-y-full fill-brand-600 text-white" style={{ left: p.l, top: p.t, ...d(p.s) }} aria-hidden />
            ))}
            <span className="absolute left-[40%] top-[50%] h-3 w-3 rounded-full bg-blue-500 ring-4 ring-blue-500/30" />
          </div>
          <Row photo="facial" title="Glow Studio" sub={t("tour.away", { km: "1.2" })} delay={1} active />
          <Row photo="haircut" title="Urban Cuts" sub={t("tour.away", { km: "2.4" })} delay={1.15} />
        </div>
      );
    case "salon":
      return (
        <div className="space-y-2.5">
          <Image src="/images/home/interior.webp" alt="" width={300} height={160} className="anim-in -mx-1 h-24 w-[calc(100%+0.5rem)] rounded-2xl object-cover" />
          <div className="anim-in flex items-center justify-between" style={d(0.2)}>
            <p className="text-sm font-bold">Glow Studio</p>
            <span className="flex items-center gap-1 text-xs font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden /> 4.8</span>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.photos")}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(["facial", "bridal", "nail"] as const).map((n, i) => <Thumb key={n} name={n} className="anim-in h-14 w-full" style={d(0.4 + i * 0.12)} />)}
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.reviews")}</p>
          <div className="anim-in rounded-2xl bg-neutral-50 p-2.5 ring-1 ring-neutral-200" style={d(0.9)}>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[9px] font-bold text-green-700"><Check className="h-3 w-3" aria-hidden /> {t("tour.verified")}</span>
            <p className="mt-1 text-[11px] leading-snug text-neutral-700">{t("tour.reviewText")}</p>
          </div>
        </div>
      );
    case "book":
      return (
        <div className="space-y-3">
          <Title>{t("tour.book")}</Title>
          <Row photo="facial" title="Facial" sub="60 min · ₹799" delay={0.1} active />
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.today")}</p>
          <div className="grid grid-cols-2 gap-2">
            {["10:00 AM", "11:30 AM", "4:30 PM", "6:00 PM"].map((s, i) => (
              <div key={s} className={cn("rounded-xl py-2 text-center text-xs font-semibold ring-1", i === 2 ? "anim-select bg-brand-600 text-white ring-brand-600" : "anim-in bg-white text-neutral-700 ring-neutral-200")} style={d(i === 2 ? 1.2 : 0.3 + i * 0.1)}>
                {s}
              </div>
            ))}
          </div>
          <Btn delay={1.5}>{t("tour.confirm")}</Btn>
        </div>
      );
    case "done":
      return (
        <div className="flex h-full flex-col items-center space-y-3 pt-3 text-center">
          <div className="relative grid h-20 w-20 place-items-center">
            <span className="anim-ring absolute inset-0 rounded-full bg-green-400/40" />
            <span className="grid h-16 w-16 place-items-center rounded-full bg-green-100 text-green-600">
              <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path className="anim-check" d="M5 13l4 4L19 7" /></svg>
            </span>
          </div>
          <p className="anim-in text-sm font-bold" style={d(0.4)}>{t("tour.confirmed")}</p>
          <div className="w-full"><Row photo="facial" title="Facial · Glow Studio" sub={`${t("tour.today")}, 4:30 PM`} delay={0.6} /></div>
          <div className="anim-in flex w-full gap-2" style={d(0.9)}>
            <span className="flex flex-1 items-center justify-center gap-1 rounded-full bg-brand-50 py-2 text-[10px] font-bold text-brand-700"><CalendarPlus className="h-3 w-3" aria-hidden /> {t("tour.addCal")}</span>
            <span className="rounded-full bg-neutral-100 px-3 py-2 text-[10px] font-bold text-neutral-700">{t("tour.share")}</span>
          </div>
          <p className="anim-in flex items-center gap-1 text-[10px] text-neutral-500" style={d(1.1)}><Bell className="h-3 w-3" aria-hidden /> {t("tour.reminder")}</p>
        </div>
      );
    case "change":
      return (
        <div className="space-y-3">
          <Row photo="facial" title="Facial · Glow Studio" sub={`${t("tour.today")}, 4:30 PM`} delay={0.1} active />
          <div className="anim-in grid grid-cols-2 gap-2" style={d(0.4)}>
            <Btn tone="ghost" delay={0.4}>{t("tour.resched")}</Btn>
            <Btn tone="ghost" delay={0.5}>{t("tour.cancel")}</Btn>
          </div>
          <div className="anim-in rounded-2xl bg-amber-50 p-3 text-center ring-1 ring-amber-200" style={d(0.9)}>
            <p className="text-xs font-bold text-amber-900">{t("tour.full")}</p>
            <p className="mt-1 text-[10px] text-amber-800">{t("tour.waitNote")}</p>
            <div className="mt-2 rounded-full bg-amber-500 py-1.5 text-[11px] font-bold text-white">{t("tour.waitlist")}</div>
          </div>
        </div>
      );
    case "rewards":
      return (
        <div className="space-y-3">
          <div className="anim-in rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-4 text-white">
            <Gift className="h-6 w-6" aria-hidden />
            <p className="mt-2 text-base font-bold">{t("tour.rewardTitle")}</p>
            <p className="text-[11px] text-white/80">{t("tour.rewardText")}</p>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.visits", { n: 3 })}</p>
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={cn("anim-in grid h-8 flex-1 place-items-center rounded-full text-xs", i < 3 ? "bg-brand-600 text-white" : "bg-neutral-100 text-neutral-400")} style={d(0.3 + i * 0.15)}>
                {i < 3 ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
            ))}
          </div>
          <div className="anim-in rounded-2xl bg-neutral-50 p-3 ring-1 ring-neutral-200" style={d(1.2)}>
            <p className="text-[10px] text-neutral-500">{t("tour.refer")}</p>
            <p className="font-mono text-sm font-bold tracking-widest">GLAM-7K2Q</p>
          </div>
        </div>
      );
    case "guide":
      return (
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-sm font-bold"><Sparkles className="h-4 w-4 text-brand-600" aria-hidden /> Beauty Guide</p>
          <div className="anim-in ml-auto w-[85%] rounded-2xl rounded-br-sm bg-brand-600 p-2.5 text-[11px] text-white" style={d(0.2)}>{t("tour.guideQ")}</div>
          <div className="anim-in w-[88%] rounded-2xl rounded-bl-sm bg-neutral-100 p-2.5 text-[11px] text-neutral-800" style={d(1)}>{t("tour.guideA")}</div>
          <Row photo="facial" title="Glow Studio" sub={t("tour.away", { km: "1.2" })} delay={1.8} active />
        </div>
      );
    case "calendar":
      return (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between"><Title>{t("tour.today")}</Title><span className="text-[10px] text-neutral-500">{t("tour.bookings", { n: 4 })}</span></div>
          {[
            ["10:00", "haircut", "Haircut", "Priya"],
            ["11:30", "facial", "Facial", "Neha"],
            ["1:00", "nail", "Manicure", "Walk-in"],
            ["4:30", "massage", "Massage", "Anil"],
          ].map(([time, ph, svc, who], i) => (
            <div key={time} className="anim-in flex items-center gap-2" style={d(0.2 + i * 0.2)}>
              <span className="w-9 shrink-0 text-[10px] font-semibold text-neutral-500">{time}</span>
              <div className={cn("flex flex-1 items-center gap-2 rounded-xl p-1.5 ring-1", i === 1 ? "bg-brand-50 ring-brand-300" : "bg-white ring-neutral-200")}>
                <Thumb name={ph} className="h-8 w-8 rounded-lg" />
                <div className="min-w-0"><p className="truncate text-[11px] font-semibold">{svc}</p><p className="truncate text-[9px] text-neutral-500">{who}</p></div>
              </div>
            </div>
          ))}
        </div>
      );
    case "team":
      return (
        <div className="space-y-2.5">
          <Title>{t("tour.services")}</Title>
          <Row photo="haircut" title="Haircut" sub="45 min · ₹399" delay={0.1} />
          <Row photo="facial" title="Facial" sub="60 min · ₹799" delay={0.25} />
          <p className="pt-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.team")}</p>
          <div className="anim-in flex -space-x-2" style={d(0.5)}>
            {["bg-brand-500", "bg-amber-500", "bg-emerald-500", "bg-sky-500"].map((c, i) => <span key={c} className={cn("grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-white ring-2 ring-white", c)}>{"RPNA"[i]}</span>)}
          </div>
          <p className="pt-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{t("tour.clients")}</p>
          <div className="anim-in space-y-1.5" style={d(0.8)}>
            {["Priya · 6 visits", "Neha · 3 visits"].map((c) => <p key={c} className="rounded-xl bg-neutral-50 px-3 py-2 text-[11px] font-medium ring-1 ring-neutral-200">{c}</p>)}
          </div>
        </div>
      );
    case "offers":
      return (
        <div className="space-y-3">
          <div className="anim-in rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-wider">{t("tour.offerTitle")}</p>
            <p className="mt-1 text-lg font-extrabold leading-tight">{t("tour.offerText")}</p>
            <p className="mt-2 inline-block rounded-md border border-dashed border-white/80 px-2 py-0.5 font-mono text-xs font-bold">FESTIVE20</p>
          </div>
          <Row photo="/images/home/business.webp" title="Glow Studio" sub={t("tour.offerText")} delay={0.6} />
          <div className="anim-in flex items-center justify-center gap-2 rounded-full bg-brand-600 py-2.5 text-xs font-bold text-white" style={d(1)}><Megaphone className="h-3.5 w-3.5" aria-hidden /> {t("tour.promote")}</div>
        </div>
      );
    case "reports":
      return (
        <div className="space-y-3">
          <Title>{t("tour.week")}</Title>
          <p className="text-xl font-extrabold text-brand-700">{t("tour.booked")}</p>
          <div className="flex h-24 items-end gap-1.5 rounded-2xl bg-neutral-50 p-2 ring-1 ring-neutral-200">
            {[35, 50, 42, 65, 58, 90, 72].map((h, i) => <span key={i} className={cn("anim-grow flex-1 rounded-t-md", i === 5 ? "bg-brand-600" : "bg-brand-300")} style={{ height: `${h}%`, ...d(0.2 + i * 0.1) }} />)}
          </div>
          <div className="anim-in flex items-center gap-2 rounded-xl bg-white p-2.5 ring-1 ring-neutral-200" style={d(1)}>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden /><span className="text-[11px] font-semibold">{t("tour.reply")}</span>
          </div>
          <div className="anim-in flex items-center gap-2 rounded-xl bg-green-50 p-2.5 text-green-800 ring-1 ring-green-200" style={d(1.3)}>
            <Check className="h-4 w-4" aria-hidden /><span className="text-[11px] font-semibold">{t("tour.weekly")}</span>
          </div>
        </div>
      );
  }
}

/** Auto-playing product tour on a phone: one scene per feature, with story-style progress, pause and step controls. */
export function HomeProductTour() {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const total = VISIBLE_SCENES.length;
  const scene = VISIBLE_SCENES[i];
  const running = playing && visible && !reduced;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Only play while the tour is on screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (n: number) => setI((n + total) % total);

  return (
    <div ref={rootRef} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-stretch lg:gap-12">
      <div className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
        <div className="tour-glow pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-300/30 blur-3xl" aria-hidden />
        <div className="tour-glow pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-amber-200/30 blur-3xl [animation-delay:-4s]" aria-hidden />
        <span key={`n${i}`} className="tour-swap pointer-events-none absolute right-6 top-3 select-none text-7xl font-black tabular-nums text-brand-600/10 sm:text-8xl" aria-hidden>
          {String(i + 1).padStart(2, "0")}
        </span>
        <p className="relative inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700 ring-1 ring-brand-100">{t(SALON_SCENES.has(scene) ? "tour.group.salons" : "tour.group.customers")}</p>
        <div key={scene} aria-live="polite" className="tour-swap relative mt-4 min-h-[9rem] sm:min-h-[10rem]">
          <h3 className="text-3xl font-bold tracking-tight sm:text-4xl">{t(`tour.${scene}.title`)}</h3>
          <p className="mt-3 max-w-xl text-lg text-neutral-600">{t(`tour.${scene}.text`)}</p>
        </div>
        <div className="relative mt-5 flex items-center gap-2">
          <button type="button" onClick={() => go(i - 1)} aria-label={t("tour.prev")} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white ring-1 ring-neutral-300 transition hover:bg-neutral-100 motion-safe:active:scale-95">
            <SkipBack className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={t(playing ? "tour.pause" : "tour.play")} className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-brand-600 text-white shadow-md shadow-brand-600/30 transition hover:bg-brand-700 motion-safe:active:scale-95">
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label={t("tour.next")} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white ring-1 ring-neutral-300 transition hover:bg-neutral-100 motion-safe:active:scale-95">
            <SkipForward className="h-4 w-4" aria-hidden />
          </button>
          <span className="ml-2 text-sm text-neutral-500">{t("tour.scene", { n: i + 1, total })}</span>
        </div>
        <ul className="relative mt-6 flex flex-wrap gap-2 lg:mt-auto lg:pt-6">
          {VISIBLE_SCENES.map((s, n) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => setI(n)}
                aria-current={n === i ? "step" : undefined}
                className={cn("cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200", n === i ? "bg-brand-600 text-white shadow-sm shadow-brand-600/30 motion-safe:scale-105" : "bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-100 motion-safe:hover:-translate-y-0.5")}
              >
                {t(`tour.${s}.title`)}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto">
        <div className="mx-auto mb-3 flex w-[260px] gap-1 sm:w-[290px]" aria-hidden>
          {VISIBLE_SCENES.map((s, n) => (
            <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200">
              {n < i || (n === i && !running && (reduced || !playing)) ? (
                <span className="block h-full w-full bg-brand-600" />
              ) : n === i ? (
                <span onAnimationEnd={() => go(i + 1)} className="anim-progress block h-full w-full bg-brand-600" style={{ ["--dur" as string]: `${SCENE_MS}ms`, animationPlayState: running ? "running" : "paused" }} />
              ) : null}
            </span>
          ))}
        </div>
        <PhoneFrame>
          <div key={scene} className="h-full">
            <Screen scene={scene} t={t} />
          </div>
        </PhoneFrame>
      </div>
    </div>
  );
}
