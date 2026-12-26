"use client";

import { formatClock, formatDateTime, WEEKDAYS, type Service, type Staff, type StaffHours, type TimeOff } from "@app/core";
import { CalendarOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Sheet } from "@/components/sheet";
import { Alert, Badge, Button, Card, Field, IconButton, Input, Select } from "@/components/ui";
import { addTimeOff, deleteTimeOff, saveStaff, setStaffActive } from "../actions";

const COLORS = ["#7c3aed", "#db2777", "#0891b2", "#16a34a", "#ea580c", "#ca8a04", "#4f46e5", "#0f766e"];

export function TeamManager({
  staff,
  hours,
  services,
  links,
  timeOff,
}: {
  staff: Staff[];
  hours: StaffHours[];
  services: Service[];
  links: { staff_id: string; service_id: string }[];
  timeOff: TimeOff[];
}) {
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  const [timeOffFor, setTimeOffFor] = useState<Staff | null>(null);
  const [, start] = useTransition();

  const summary = (id: string) => {
    const rows = hours.filter((h) => h.staff_id === id).sort((a, b) => a.weekday - b.weekday);
    if (!rows.length) return "No working hours set";
    return rows.map((h) => `${WEEKDAYS[h.weekday].slice(0, 3)} ${formatClock(h.start_time)}–${formatClock(h.end_time)}`).join(" · ");
  };

  return (
    <div className="space-y-6">
      <Button onClick={() => setEditing("new")}>
        <Plus className="h-4 w-4" /> Add team member
      </Button>

      <Card className="divide-y divide-neutral-200">
        {staff.map((s) => (
          <div key={s.id} className={`flex flex-wrap items-center gap-4 p-4 ${s.is_active ? "" : "opacity-50"}`}>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full font-bold text-white" style={{ background: s.color }}>
              {s.name[0]}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {s.name} {s.title && <span className="font-normal text-neutral-500">· {s.title}</span>}
                {!s.is_active && <Badge className="ml-2">Inactive</Badge>}
              </p>
              <p className="truncate text-xs text-neutral-500">{summary(s.id)}</p>
              <p className="text-xs text-neutral-500">{links.filter((l) => l.staff_id === s.id).length} services</p>
            </div>
            {/* Phones: actions sit in an even row under the member; inline from sm up. */}
            <div className="grid w-full grid-cols-3 gap-1 sm:flex sm:w-auto">
              <Button variant="ghost" size="sm" className="px-2" onClick={() => setTimeOffFor(s)}>
                <CalendarOff className="h-4 w-4" /> Time off
              </Button>
              <Button variant="ghost" size="sm" className="px-2" onClick={() => setEditing(s)}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
              <Button variant="ghost" size="sm" className="px-2" onClick={() =>
                start(async () => {
                  const { error } = await setStaffActive(s.id, !s.is_active);
                  if (error) alert(error);
                })
              }>
                {s.is_active ? "Deactivate" : "Activate"}
              </Button>
            </div>
          </div>
        ))}
      </Card>

      {timeOff.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Upcoming time off</h2>
          <Card className="divide-y divide-neutral-200">
            {timeOff.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-3 text-sm">
                <div className="min-w-0 flex-1 sm:flex sm:gap-3">
                <span className="block font-medium">{staff.find((s) => s.id === t.staff_id)?.name}</span>
                <span className="block text-neutral-600">
                  {formatDateTime(t.starts_at)} → {formatDateTime(t.ends_at)} {t.reason && `· ${t.reason}`}
                </span>
                </div>
                <IconButton label="Delete" className="hover:text-red-600" onClick={() => start(() => deleteTimeOff(t.id))}>
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
          </Card>
        </section>
      )}

      {editing && (
        <StaffDialog
          member={editing === "new" ? null : editing}
          hours={editing === "new" ? [] : hours.filter((h) => h.staff_id === editing.id)}
          services={services}
          assigned={editing === "new" ? services.map((s) => s.id) : links.filter((l) => l.staff_id === editing.id).map((l) => l.service_id)}
          onClose={() => setEditing(null)}
        />
      )}
      {timeOffFor && <TimeOffDialog member={timeOffFor} onClose={() => setTimeOffFor(null)} />}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Sheet title={title} size="lg" onClose={onClose}>
      {children}
    </Sheet>
  );
}

function StaffDialog({
  member,
  hours,
  services,
  assigned,
  onClose,
}: {
  member: Staff | null;
  hours: StaffHours[];
  services: Service[];
  assigned: string[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(saveStaff, undefined);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  const isNew = !member;

  return (
    <Modal title={member ? `Edit ${member.name}` : "New team member"} onClose={onClose}>
      <form action={action} className="space-y-5">
        {member && <input type="hidden" name="id" value={member.id} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <Input name="name" defaultValue={member?.name} required />
          </Field>
          <Field label="Job title">
            <Input name="title" defaultValue={member?.title ?? ""} placeholder="e.g. Senior Stylist" />
          </Field>
          <Field label="Commission (%)" hint="Share of completed service sales, used on the Staff pay page.">
            <Input name="commission_percent" type="number" min="0" max="100" step="0.5" defaultValue={member?.commission_percent ?? 0} />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Calendar colour</p>
          <div className="flex flex-wrap gap-3">
            {COLORS.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="color" value={c} defaultChecked={(member?.color ?? COLORS[0]) === c} className="peer sr-only" />
                <span className="block h-8 w-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-neutral-900" style={{ background: c }} />
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Working hours</p>
          <div className="space-y-2">
            {WEEKDAYS.map((day, d) => {
              const h = hours.find((x) => x.weekday === d);
              const on = h ? true : isNew ? d !== 0 : false;
              return (
                <div key={day} className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-1 text-sm sm:grid-cols-[8rem_1fr_auto_1fr] sm:gap-x-3">
                  <label className="col-span-3 flex items-center gap-2 py-1 sm:col-span-1">
                    <input type="checkbox" name={`day_${d}_on`} defaultChecked={on} className="accent-brand-600" />
                    {day}
                  </label>
                  <Input type="time" name={`day_${d}_start`} defaultValue={h?.start_time.slice(0, 5) ?? "10:00"} className="min-w-0" />
                  <span>–</span>
                  <Input type="time" name={`day_${d}_end`} defaultValue={h?.end_time.slice(0, 5) ?? "20:00"} className="min-w-0" />
                </div>
              );
            })}
          </div>
        </div>
        {services.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium">Services</p>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => (
                <label key={s.id} className="flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-2 text-sm sm:py-1.5">
                  <input type="checkbox" name="service_ids" value={s.id} defaultChecked={assigned.includes(s.id)} className="accent-brand-600" />
                  {s.name}
                </label>
              ))}
            </div>
          </div>
        )}
        {state?.error && <Alert>{state.error}</Alert>}
        <div className="flex gap-2">
          <Button disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TimeOffDialog({ member, onClose }: { member: Staff; onClose: () => void }) {
  const [state, action, pending] = useActionState(addTimeOff, undefined);
  const [allDay, setAllDay] = useState(true);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Modal title={`Time off for ${member.name}`} onClose={onClose}>
      <form action={action} className="space-y-4">
        <input type="hidden" name="staff_id" value={member.id} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="all_day" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="accent-brand-600" />
          All day
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="From">
            <Input type="date" name="date" required />
          </Field>
          <Field label="To">
            <Input type="date" name="end_date" />
          </Field>
          {!allDay && (
            <>
              <Field label="Start time">
                <Input type="time" name="start" defaultValue="13:00" />
              </Field>
              <Field label="End time">
                <Input type="time" name="end" defaultValue="14:00" />
              </Field>
            </>
          )}
        </div>
        <Field label="Reason">
          <Select name="reason" defaultValue="Leave">
            <option>Leave</option>
            <option>Lunch break</option>
            <option>Sick</option>
            <option>Training</option>
            <option>Other</option>
          </Select>
        </Field>
        {state?.error && <Alert>{state.error}</Alert>}
        <Button disabled={pending}>Save</Button>
      </form>
    </Modal>
  );
}
