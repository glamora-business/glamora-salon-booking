"use client";

import { formatDate, formatINR, formatTime } from "@app/core";
import { Banknote, CalendarDays, CircleCheck, LayoutDashboard, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge, ButtonLink, Card, cn } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

export type DemoAppt = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  price: number;
  paid: boolean;
  method: string | null;
  service: string;
  staff: string;
  staffColor: string;
  client: string;
};
type DemoClient = { name: string; visits: number; spent: number; last: string | null };
type Tab = "today" | "calendar" | "clients" | "cash";

const TABS: { id: Tab; icon: ReactNode }[] = [
  { id: "today", icon: <LayoutDashboard className="h-4 w-4" aria-hidden /> },
  { id: "calendar", icon: <CalendarDays className="h-4 w-4" aria-hidden /> },
  { id: "clients", icon: <UserRound className="h-4 w-4" aria-hidden /> },
  { id: "cash", icon: <Banknote className="h-4 w-4" aria-hidden /> },
];

const TONE: Record<string, "green" | "brand" | "amber" | "red" | "neutral"> = { completed: "green", confirmed: "brand", booked: "amber", cancelled: "red", no_show: "red" };

export function DemoDashboard({ today, clients, salesByMethod, totalWeek }: { today: DemoAppt[]; clients: DemoClient[]; salesByMethod: Record<string, number>; totalWeek: number }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("today");
  // Marking a visit as done only changes this screen; nothing is sent anywhere.
  const [done, setDone] = useState<Set<string>>(new Set());
  const rows = today.map((a) => (done.has(a.id) ? { ...a, status: "completed", paid: true } : a));
  const live = rows.filter((a) => a.status !== "cancelled" && a.status !== "no_show");
  const completed = live.filter((a) => a.status === "completed");
  const remaining = live.filter((a) => a.status === "booked" || a.status === "confirmed");
  const collected = completed.reduce((s, a) => s + a.price, 0);
  const label = (s: string) => t(`demo.status.${s}`);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
        <div className="min-w-0">
          <p className="font-semibold">{t("demo.title")}</p>
          <p className="text-sm text-neutral-600">{t("demo.banner")}</p>
        </div>
        <ButtonLink href="/signup?next=/business/onboarding" size="md">
          {t("demo.cta")}
        </ButtonLink>
      </div>

      <div role="tablist" aria-label={t("demo.title")} className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
        {TABS.map(({ id, icon }) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              tab === id ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-200 bg-white hover:border-brand-300",
            )}
          >
            {icon} {t(`demo.tab.${id}`)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "today" && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label={t("demo.stat.visits")} value={String(live.length)} />
              <Stat label={t("demo.stat.remaining")} value={String(remaining.length)} />
              <Stat label={t("demo.stat.collected")} value={formatINR(collected)} />
            </div>
            <Card className="p-4 sm:p-5">
              <h2 className="font-semibold">{t("demo.upcoming")}</h2>
              <ul className="mt-3 divide-y divide-neutral-200">
                {rows.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {formatTime(a.starts_at)} · {a.service}
                      </p>
                      <p className="text-sm text-neutral-500">
                        {a.client} · {a.staff}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={TONE[a.status] ?? "neutral"}>{label(a.status)}</Badge>
                      <span className="text-sm font-semibold">{formatINR(a.price)}</span>
                      {(a.status === "booked" || a.status === "confirmed") && (
                        <button
                          type="button"
                          onClick={() => setDone((s) => new Set(s).add(a.id))}
                          className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold hover:border-brand-300 hover:text-brand-700"
                        >
                          <CircleCheck className="h-3.5 w-3.5" aria-hidden /> {t("demo.markDone")}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}

        {tab === "calendar" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from(new Set(rows.map((a) => a.staff))).map((staff) => {
              const mine = rows.filter((a) => a.staff === staff);
              return (
                <Card key={staff} className="p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className="h-3 w-3 rounded-full" style={{ background: mine[0]?.staffColor }} aria-hidden /> {staff}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {mine.map((a) => (
                      <li key={a.id} className="rounded-xl border-l-4 bg-neutral-50 p-3 text-sm" style={{ borderColor: a.staffColor }}>
                        <p className="font-semibold">
                          {formatTime(a.starts_at)} – {formatTime(a.ends_at)}
                        </p>
                        <p>{a.service}</p>
                        <p className="text-neutral-500">{a.client}</p>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        )}

        {tab === "clients" && (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="p-3 font-medium">{t("demo.col.name")}</th>
                  <th className="p-3 font-medium">{t("demo.col.visits")}</th>
                  <th className="p-3 font-medium">{t("demo.col.spent")}</th>
                  <th className="p-3 font-medium">{t("demo.col.last")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {clients.map((c) => (
                  <tr key={c.name}>
                    <td className="p-3 font-medium">{c.name}</td>
                    <td className="p-3">{c.visits}</td>
                    <td className="p-3">{formatINR(c.spent)}</td>
                    <td className="p-3 text-neutral-500">{c.last ? formatDate(c.last, { day: "numeric", month: "short" }) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {tab === "cash" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat label={t("demo.stat.week")} value={formatINR(totalWeek)} />
              {(["cash", "upi", "card"] as const).map((m) => (
                <Stat key={m} label={t(`demo.method.${m}`)} value={formatINR(salesByMethod[m] ?? 0)} />
              ))}
            </div>
            <p className="text-sm text-neutral-500">{t("demo.cashNote")}</p>
          </div>
        )}
      </div>

      <Card className="mt-8 flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="font-semibold">{t("demo.ready")}</p>
          <p className="text-sm text-neutral-500">{t("demo.readyText")}</p>
        </div>
        <ButtonLink href="/signup?next=/business/onboarding" size="lg">
          {t("demo.cta")}
        </ButtonLink>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Card>
  );
}
