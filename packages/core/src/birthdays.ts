import { addDays } from "./time";

export interface BirthdayClient {
  id: string;
  full_name: string;
  phone: string | null;
  /** YYYY-MM-DD, any year. */
  birthday: string | null;
  marketing_opt_out?: boolean | null;
}

export interface UpcomingBirthday {
  client: BirthdayClient;
  /** The IST date this year (or next) on which the birthday is celebrated. */
  date: string;
  daysAway: number;
}

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Birthdays from `today` through the next `span - 1` days, soonest first. 29 February is celebrated on 28 February in non-leap years. */
export function upcomingBirthdays(clients: BirthdayClient[], today: string, span = 7): UpcomingBirthday[] {
  const out: UpcomingBirthday[] = [];
  for (const c of clients) {
    if (!c.birthday || c.marketing_opt_out) continue;
    const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(c.birthday);
    if (!m) continue;
    for (let i = 0; i < span; i++) {
      const date = addDays(today, i);
      const [y, month, day] = date.split("-").map(Number);
      const leapDay = m[1] === "02" && m[2] === "29" && !isLeap(y);
      const matches = leapDay ? month === 2 && day === 28 : Number(m[1]) === month && Number(m[2]) === day;
      if (matches) {
        out.push({ client: c, date, daysAway: i });
        break;
      }
    }
  }
  return out.sort((a, b) => a.daysAway - b.daysAway || a.client.full_name.localeCompare(b.client.full_name));
}

export function birthdayMessage(clientName: string, salonName: string): string {
  const first = clientName.trim().split(/\s+/)[0] || "there";
  return `Happy birthday ${first}! Everyone at ${salonName} wishes you a wonderful day. Treat yourself, we would love to see you soon.`;
}
