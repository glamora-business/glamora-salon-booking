"use client";

import {
  addDays,
  APPOINTMENT_STATUS_LABEL,
  formatDay,
  formatDuration,
  formatINR,
  formatTime,
  istDateString,
  istMinutesOfDay,
  istTimeString,
  weekdayOf,
  type Client,
  type Service,
  type Staff,
  type StaffHours,
  type TimeOff,
} from "@app/core";
import type { CalendarAppointment } from "@app/db";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Sheet } from "@/components/sheet";
import { Alert, Badge, Button, buttonClass, cn, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { useMediaQuery } from "@/components/use-media-query";
import { createAppointment, rescheduleAppointment, updateAppointment, redeemPackageSession } from "../actions";

const START_HOUR = 7;
const END_HOUR = 23;
const PX_PER_MIN = 1.1;

type Props = {
  view: "day" | "week";
  date: string;
  from: string;
  appointments: CalendarAppointment[];
  staff: Staff[];
  hours: StaffHours[];
  services: Service[];
  clients: Pick<Client, "id" | "full_name" | "phone">[];
  timeOff: TimeOff[];
  /** Stylists can see their calendar but not change it. */
  readOnly?: boolean;
};

type Draft = { date: string; time: string; staffId: string } | null;

export function CalendarView(props: Props) {
  const { date, from, appointments, staff } = props;
  // A 7-day grid can't fit a phone, so below `md` the calendar always shows a single day.
  const wide = useMediaQuery("(min-width: 768px)");
  const view = wide ? props.view : "day";
  const router = useRouter();
  const [selected, setSelected] = useState<CalendarAppointment | null>(null);
  const [draft, setDraft] = useState<Draft>(null);
  const [staffFilter, setStaffFilter] = useState<string>("all");

  // Keep the open panel in sync after server refreshes.
  useEffect(() => {
    if (selected) setSelected(appointments.find((a) => a.id === selected.id) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments]);

  const step = view === "week" ? 7 : 1;
  const href = (d: string, v = view) => `/business/calendar?date=${d}&view=${v}`;
  const title =
    view === "day"
      ? formatDay(date, { weekday: "long", day: "numeric", month: "long" })
      : `${formatDay(from, { day: "numeric", month: "short" })} – ${formatDay(addDays(from, 6), { day: "numeric", month: "short", year: "numeric" })}`;

  const dayTotal = appointments.filter((a) => !["cancelled", "no_show"].includes(a.status));

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="order-first w-full truncate text-lg font-bold md:order-none md:w-auto md:max-w-[40vw] lg:max-w-none">{title}</h1>
          <Link href={href(istDateString())} className={buttonClass("outline", "sm")}>
            Today
          </Link>
          <div className="flex md:order-first">
            <Link href={href(addDays(date, -step))} className="grid h-10 w-10 place-items-center rounded-l-full border border-neutral-300 bg-white hover:bg-neutral-50 sm:h-8 sm:w-8" aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link href={href(addDays(date, step))} className="grid h-10 w-10 place-items-center rounded-r-full border border-l-0 border-neutral-300 bg-white hover:bg-neutral-50 sm:h-8 sm:w-8" aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && router.push(href(e.target.value))}
            className="h-10 min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-3 text-base sm:h-8 sm:flex-none sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
        {view === "week" && (
          <Select value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className="h-10 w-auto! rounded-full sm:h-8">
            <option value="all">All team</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
        <div className="hidden rounded-full border border-neutral-300 bg-white p-0.5 text-sm md:flex">
          {(["day", "week"] as const).map((v) => (
            <Link key={v} href={href(date, v)} className={cn("rounded-full px-3 py-1 capitalize", view === v ? "bg-neutral-950 text-white" : "")}>
              {v}
            </Link>
          ))}
        </div>
        {!props.readOnly && (
          <Button size="sm" className="flex-1 md:flex-none" onClick={() => setDraft({ date, time: "10:00", staffId: staff[0]?.id ?? "" })}>
            <Plus className="h-4 w-4" /> New appointment
          </Button>
        )}
        </div>
      </div>

      <p className="mb-3 text-sm text-neutral-500">
        {dayTotal.length} appointment{dayTotal.length === 1 ? "" : "s"} · {formatINR(dayTotal.reduce((s, a) => s + Number(a.price), 0))} booked
      </p>

      {staff.length === 0 ? (
        <EmptyState title="Add your team first" description="The calendar shows one column per team member." action={<Link href="/business/team" className={buttonClass()}>Go to Team</Link>} />
      ) : view === "day" ? (
        <DayGrid {...props} onSelect={setSelected} onEmptyClick={props.readOnly ? () => {} : setDraft} />
      ) : (
        <WeekGrid {...props} staffFilter={staffFilter} onSelect={setSelected} onEmptyClick={props.readOnly ? () => {} : setDraft} />
      )}

      {selected && <AppointmentPanel appt={selected} staff={staff} readOnly={props.readOnly} onClose={() => setSelected(null)} />}
      {draft && <NewAppointmentDialog {...props} draft={draft} onClose={() => setDraft(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- grids

function TimeGutter() {
  return (
    <div className="sticky left-0 z-20 w-12 shrink-0 border-r border-neutral-200 bg-white sm:w-14">
      <div className="h-12 border-b border-neutral-200" />
      {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
        <div key={i} className="relative text-right text-[11px] text-neutral-400" style={{ height: 60 * PX_PER_MIN }}>
          <span className="absolute -top-2 right-2">{formatHour(START_HOUR + i)}</span>
        </div>
      ))}
    </div>
  );
}

function formatHour(h: number) {
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;
}

function Column({
  header,
  date,
  staffId,
  working,
  blocks,
  appts,
  colorOf,
  onSelect,
  onEmptyClick,
}: {
  header: React.ReactNode;
  date: string;
  staffId: string;
  working: { start: number; end: number }[];
  blocks: { start: number; end: number; label: string }[];
  appts: CalendarAppointment[];
  colorOf: (a: CalendarAppointment) => string;
  onSelect: (a: CalendarAppointment) => void;
  onEmptyClick: (d: Draft) => void;
}) {
  const total = (END_HOUR - START_HOUR) * 60;
  const isToday = date === istDateString();
  const nowMin = istMinutesOfDay(new Date()) - START_HOUR * 60;

  return (
    <div className="min-w-[7.5rem] flex-1 border-r border-neutral-200 last:border-r-0 sm:min-w-36">
      <div className={cn("sticky top-0 z-10 flex h-12 items-center justify-center border-b border-neutral-200 bg-white px-2 text-center text-sm font-semibold", isToday && "text-brand-700")}>
        {header}
      </div>
      <div
        className="relative cursor-pointer bg-neutral-100"
        style={{ height: total * PX_PER_MIN }}
        onClick={(e) => {
          const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
          const min = Math.floor(y / PX_PER_MIN / 15) * 15 + START_HOUR * 60;
          onEmptyClick({ date, staffId, time: `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}` });
        }}
      >
        {working.map((w, i) => (
          <div key={i} className="absolute inset-x-0 bg-white" style={{ top: (w.start - START_HOUR * 60) * PX_PER_MIN, height: (w.end - w.start) * PX_PER_MIN }} />
        ))}
        {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
          <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-neutral-100" style={{ top: i * 60 * PX_PER_MIN }} />
        ))}
        {blocks.map((b, i) => (
          <div
            key={i}
            className="absolute inset-x-1 rounded-md bg-[repeating-linear-gradient(45deg,#e5e5e5,#e5e5e5_6px,#f5f5f5_6px,#f5f5f5_12px)] p-1 text-[11px] text-neutral-500"
            style={{ top: (b.start - START_HOUR * 60) * PX_PER_MIN, height: (b.end - b.start) * PX_PER_MIN }}
          >
            {b.label}
          </div>
        ))}
        {isToday && nowMin > 0 && nowMin < total && (
          <div className="pointer-events-none absolute inset-x-0 z-[5] border-t-2 border-red-500" style={{ top: nowMin * PX_PER_MIN }} />
        )}
        {appts.map((a) => {
          const start = istMinutesOfDay(a.starts_at);
          const dur = (new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 60_000;
          const muted = a.status === "cancelled" || a.status === "no_show";
          return (
            <button
              key={a.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(a);
              }}
              className={cn("absolute inset-x-1 z-[6] overflow-hidden rounded-md border-l-4 px-1.5 py-1 text-left text-xs shadow-sm", muted && "opacity-50 line-through")}
              style={{
                top: (start - START_HOUR * 60) * PX_PER_MIN,
                height: Math.max(dur * PX_PER_MIN, 26),
                background: `${colorOf(a)}1f`,
                borderColor: colorOf(a),
              }}
            >
              <p className="font-semibold">
                {formatTime(a.starts_at)} {a.client?.full_name}
              </p>
              <p className="truncate text-neutral-600">{a.service?.name}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function workingFor(hours: StaffHours[], staffId: string, date: string) {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return hours.filter((h) => h.staff_id === staffId && h.weekday === weekdayOf(date)).map((h) => ({ start: toMin(h.start_time), end: toMin(h.end_time) }));
}

function blocksFor(timeOff: TimeOff[], staffId: string, date: string) {
  return timeOff
    .filter((t) => t.staff_id === staffId)
    .map((t) => {
      const s = istDateString(t.starts_at) < date ? 0 : istMinutesOfDay(t.starts_at);
      const e = istDateString(t.ends_at) > date ? 24 * 60 : istMinutesOfDay(t.ends_at);
      return { start: Math.max(s, START_HOUR * 60), end: Math.min(e, END_HOUR * 60), label: t.reason || "Time off", day: date, ok: istDateString(t.starts_at) <= date && istDateString(t.ends_at) >= date };
    })
    .filter((b) => b.ok && b.end > b.start);
}

function DayGrid({ date, staff, hours, timeOff, appointments, onSelect, onEmptyClick }: Props & { onSelect: (a: CalendarAppointment) => void; onEmptyClick: (d: Draft) => void }) {
  const colorOf = (a: CalendarAppointment) => staff.find((s) => s.id === a.staff_id)?.color ?? "#7c3aed";
  return (
    <div className="max-h-[calc(100dvh-14rem)] overflow-auto overscroll-contain rounded-2xl border border-neutral-200 bg-white lg:max-h-[75vh]">
      <div className="flex min-w-max">
        <TimeGutter />
        {staff.map((s) => (
          <Column
            key={s.id}
            header={
              <span className="flex min-w-0 items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs text-white" style={{ background: s.color }}>
                  {s.name[0]}
                </span>
                <span className="truncate">{s.name}</span>
              </span>
            }
            date={date}
            staffId={s.id}
            working={workingFor(hours, s.id, date)}
            blocks={blocksFor(timeOff, s.id, date)}
            appts={appointments.filter((a) => a.staff_id === s.id)}
            colorOf={colorOf}
            onSelect={onSelect}
            onEmptyClick={onEmptyClick}
          />
        ))}
      </div>
    </div>
  );
}

function WeekGrid({
  from,
  staff,
  hours,
  timeOff,
  appointments,
  staffFilter,
  onSelect,
  onEmptyClick,
}: Props & { staffFilter: string; onSelect: (a: CalendarAppointment) => void; onEmptyClick: (d: Draft) => void }) {
  const colorOf = (a: CalendarAppointment) => staff.find((s) => s.id === a.staff_id)?.color ?? "#7c3aed";
  const filtered = staffFilter === "all" ? appointments : appointments.filter((a) => a.staff_id === staffFilter);
  const staffForWorking = staffFilter === "all" ? staff : staff.filter((s) => s.id === staffFilter);
  return (
    <div className="max-h-[calc(100dvh-14rem)] overflow-auto overscroll-contain rounded-2xl border border-neutral-200 bg-white lg:max-h-[75vh]">
      <div className="flex min-w-max">
        <TimeGutter />
        {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => (
          <Column
            key={d}
            header={formatDay(d)}
            date={d}
            staffId={staffFilter === "all" ? (staff[0]?.id ?? "") : staffFilter}
            working={staffForWorking.flatMap((s) => workingFor(hours, s.id, d))}
            blocks={staffFilter === "all" ? [] : blocksFor(timeOff, staffFilter, d)}
            appts={filtered.filter((a) => istDateString(a.starts_at) === d)}
            colorOf={colorOf}
            onSelect={onSelect}
            onEmptyClick={onEmptyClick}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- panels

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Sheet title={title} placement="right" onClose={onClose}>
      {children}
    </Sheet>
  );
}

function AppointmentPanel({ appt, staff, readOnly, onClose }: { appt: CalendarAppointment; staff: Staff[]; readOnly?: boolean; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [state, action, saving] = useActionState(rescheduleAppointment, undefined);
  const member = staff.find((s) => s.id === appt.staff_id);
  const active = !readOnly && (appt.status === "booked" || appt.status === "confirmed");

  useEffect(() => {
    if (state?.ok) setRescheduling(false);
  }, [state]);

  const run = (patch: Parameters<typeof updateAppointment>[1]) =>
    start(async () => {
      const res = await updateAppointment(appt.id, patch);
      setError(res?.error ?? null);
    });

  const tone = appt.status === "completed" ? "green" : appt.status === "cancelled" || appt.status === "no_show" ? "red" : "brand";

  return (
    <Drawer title="Appointment" onClose={onClose}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone={tone}>{APPOINTMENT_STATUS_LABEL[appt.status]}</Badge>
          <Badge>{appt.source === "online" ? "Booked online" : appt.source === "phone" ? "Phone" : "Walk-in"}</Badge>
          {appt.paid && <Badge tone="green">Paid · {appt.payment_method?.toUpperCase()}</Badge>}
        </div>
        {Number(appt.credit_applied ?? 0) > 0 && (
          <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            Customer prepaid {formatINR(Number(appt.credit_applied))} with Glamora credit.{" "}
            {Number(appt.price) - Number(appt.credit_applied) - Number(appt.amount_paid_online) > 0
              ? `Collect ${formatINR(Number(appt.price) - Number(appt.credit_applied) - Number(appt.amount_paid_online))} at the salon.`
              : "Nothing to collect."}
          </p>
        )}
        {appt.package_purchase_id && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Paid with a package session. Nothing to collect.</p>}
        <div>
          <p className="text-2xl font-bold">{appt.client?.full_name}</p>
          {appt.client?.phone && (
            <a href={`tel:${appt.client.phone}`} className="text-sm text-brand-700">
              {appt.client.phone}
            </a>
          )}
          <Link href={`/business/clients/${appt.client_id}`} className="ml-3 text-sm text-neutral-500 underline">
            View client
          </Link>
        </div>
        <div className="rounded-xl bg-neutral-50 p-4 text-sm">
          <p className="font-semibold">{appt.service?.name}</p>
          <p className="text-neutral-600">
            {formatDay(istDateString(appt.starts_at), { weekday: "long", day: "numeric", month: "long" })} · {formatTime(appt.starts_at)}–{formatTime(appt.ends_at)}
          </p>
          <p className="text-neutral-600">
            with {member?.name} · {formatDuration(appt.service?.duration_min ?? 0)} · {formatINR(appt.price)}
          </p>
          {appt.notes && <p className="mt-2 border-t border-neutral-200 pt-2">“{appt.notes}”</p>}
        </div>

        {error && <Alert>{error}</Alert>}

        {active && !rescheduling && (
          <div className="space-y-2">
            {appt.status === "booked" && (
              <Button variant="outline" className="w-full" disabled={pending} onClick={() => run({ status: "confirmed" })}>
                Confirm
              </Button>
            )}
            <div className="grid grid-cols-3 gap-2">
              {["cash", "upi", "card"].map((m) => (
                <Button key={m} className="px-2" disabled={pending} onClick={() => run({ status: "completed", paid: true, payment_method: m })}>
                  Paid {m.toUpperCase()}
                </Button>
              ))}
            </div>
            {!appt.paid && !appt.package_purchase_id && appt.customer_id && (
              <Button variant="outline" className="w-full" disabled={pending} onClick={() => start(async () => setError((await redeemPackageSession(appt.id))?.error ?? null))}>
                Use package session
              </Button>
            )}
            <Button variant="outline" className="w-full" onClick={() => setRescheduling(true)}>
              Reschedule
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" disabled={pending} onClick={() => run({ status: "no_show" })}>
                No-show
              </Button>
              <Button
                variant="ghost"
                className="text-red-600"
                disabled={pending}
                onClick={() => confirm("Cancel this appointment?") && run({ status: "cancelled" })}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {rescheduling && (
          <form action={action} className="space-y-3 rounded-xl border border-neutral-200 p-4">
            <input type="hidden" name="id" value={appt.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Date">
                <Input type="date" name="date" defaultValue={istDateString(appt.starts_at)} required />
              </Field>
              <Field label="Time">
                <Input type="time" name="time" step={900} defaultValue={istTimeString(appt.starts_at)} required />
              </Field>
            </div>
            <Field label="Team member">
              <Select name="staff_id" defaultValue={appt.staff_id}>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            {state?.error && <Alert>{state.error}</Alert>}
            <div className="flex gap-2">
              <Button disabled={saving}>Save</Button>
              <Button type="button" variant="ghost" onClick={() => setRescheduling(false)}>
                Back
              </Button>
            </div>
          </form>
        )}

        {!readOnly && appt.status === "completed" && !appt.paid && (
          <Button className="w-full" disabled={pending} onClick={() => run({ paid: true, payment_method: "cash" })}>
            Mark as paid
          </Button>
        )}
        {!readOnly && (appt.status === "cancelled" || appt.status === "no_show") && (
          <Button variant="outline" className="w-full" disabled={pending} onClick={() => run({ status: "confirmed" })}>
            Restore appointment
          </Button>
        )}
      </div>
    </Drawer>
  );
}

function NewAppointmentDialog({ draft, staff, services, clients, onClose }: Props & { draft: NonNullable<Draft>; onClose: () => void }) {
  const [state, action, pending] = useActionState(createAppointment, undefined);
  const [clientMode, setClientMode] = useState<"existing" | "new">(clients.length ? "existing" : "new");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const service = services.find((s) => s.id === serviceId);

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  return (
    <Drawer title="New appointment" onClose={onClose}>
      {services.length === 0 ? (
        <EmptyState title="Add a service first" action={<Link href="/business/services" className={buttonClass()}>Go to Services</Link>} />
      ) : (
        <form action={action} className="space-y-4">
          <div>
            <div className="mb-2 flex gap-2 text-sm">
              <button type="button" onClick={() => setClientMode("existing")} className={cn("rounded-full px-4 py-2 sm:px-3 sm:py-1", clientMode === "existing" ? "bg-neutral-950 text-white" : "bg-neutral-100")}>
                Existing client
              </button>
              <button type="button" onClick={() => setClientMode("new")} className={cn("rounded-full px-4 py-2 sm:px-3 sm:py-1", clientMode === "new" ? "bg-neutral-950 text-white" : "bg-neutral-100")}>
                New client
              </button>
            </div>
            {clientMode === "existing" ? (
              <Select name="client_id" required defaultValue="">
                <option value="" disabled>
                  Select client…
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </option>
                ))}
              </Select>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Input name="new_client_name" placeholder="Full name" required />
                <Input name="new_client_phone" placeholder="Mobile" type="tel" />
              </div>
            )}
          </div>
          <Field label="Service">
            <Select name="service_id" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {formatDuration(s.duration_min)} · {formatINR(s.price)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Team member">
            <Select name="staff_id" defaultValue={draft.staffId}>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Date">
              <Input type="date" name="date" defaultValue={draft.date} required />
            </Field>
            <Field label="Start time">
              <Input type="time" name="time" step={900} defaultValue={draft.time} required />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)">
              <Input type="number" name="price" min={0} key={serviceId} defaultValue={service?.price ?? 0} />
            </Field>
            <Field label="Source">
              <Select name="source" defaultValue="walk_in">
                <option value="walk_in">Walk-in</option>
                <option value="phone">Phone</option>
              </Select>
            </Field>
          </div>
          <Field label="Notes">
            <Textarea name="notes" />
          </Field>
          {state?.error && <Alert>{state.error}</Alert>}
          <Button size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save appointment"}
          </Button>
        </form>
      )}
    </Drawer>
  );
}
