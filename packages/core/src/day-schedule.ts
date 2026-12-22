export interface ScheduleItem {
  starts_at: string;
  status: string;
  client?: { full_name: string } | null;
  service?: { name: string } | null;
  staff_name?: string | null;
}

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).toLowerCase();

/** Appointments that belong on the day sheet: everything except cancelled bookings, in time order. */
export function scheduleItems<T extends ScheduleItem>(items: T[]): T[] {
  return items.filter((i) => i.status !== "cancelled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

/** Plain text for a WhatsApp group or a printout: one line per appointment. */
export function scheduleText(salonName: string, dateLabel: string, items: ScheduleItem[]): string {
  const rows = scheduleItems(items);
  const head = `${salonName} - ${dateLabel}`;
  if (!rows.length) return `${head}\nNo appointments.`;
  const lines = rows.map((r) => {
    const parts = [time(r.starts_at), r.client?.full_name ?? "Client", r.service?.name, r.staff_name ? `with ${r.staff_name}` : null].filter(Boolean);
    return `${parts[0]}  ${parts.slice(1).join(" - ")}`;
  });
  return `${head}\n${rows.length} appointment${rows.length === 1 ? "" : "s"}\n\n${lines.join("\n")}`;
}
