/** Sample data for demo mode. Pure: turns today's date into rows ready to insert. */
import { addDays, istToDate } from "./time";

export const DEMO_SUFFIX = " (Demo)";

export const DEMO_SERVICES = [
  { key: "haircut", name: "Haircut", duration_min: 45, price: 399 },
  { key: "facial", name: "Facial", duration_min: 60, price: 799 },
  { key: "manicure", name: "Manicure", duration_min: 45, price: 499 },
  { key: "massage", name: "Head massage", duration_min: 30, price: 349 },
  { key: "bridal", name: "Bridal makeup", duration_min: 120, price: 4999 },
] as const;
export const DEMO_STAFF = [
  { name: "Anita", title: "Senior Stylist", color: "#7c3aed" },
  { name: "Rohan", title: "Stylist", color: "#0891b2" },
] as const;
export const DEMO_CLIENTS = ["Priya Sharma", "Neha Verma", "Aarti Singh", "Kavya Iyer", "Sneha Patil", "Ritu Kapoor", "Meera Nair", "Pooja Gupta"] as const;

type ServiceKey = (typeof DEMO_SERVICES)[number]["key"];
type Plan = { day: number; time: string; staff: 0 | 1; service: ServiceKey; client: number; status: "completed" | "confirmed" | "booked" | "cancelled" | "no_show"; method?: "cash" | "upi" | "card" };

// Day offsets: negative = past. Times never overlap for the same staff member on the same day.
const PLAN: Plan[] = [
  { day: -6, time: "10:00", staff: 0, service: "haircut", client: 0, status: "completed", method: "upi" },
  { day: -6, time: "12:00", staff: 1, service: "facial", client: 1, status: "completed", method: "cash" },
  { day: -5, time: "11:00", staff: 0, service: "manicure", client: 2, status: "completed", method: "card" },
  { day: -5, time: "15:00", staff: 1, service: "haircut", client: 3, status: "completed", method: "upi" },
  { day: -4, time: "10:30", staff: 0, service: "facial", client: 4, status: "completed", method: "upi" },
  { day: -4, time: "14:00", staff: 1, service: "massage", client: 5, status: "no_show" },
  { day: -3, time: "12:00", staff: 0, service: "bridal", client: 6, status: "completed", method: "card" },
  { day: -3, time: "16:00", staff: 1, service: "haircut", client: 7, status: "completed", method: "cash" },
  { day: -2, time: "10:00", staff: 1, service: "manicure", client: 0, status: "completed", method: "upi" },
  { day: -2, time: "13:00", staff: 0, service: "facial", client: 2, status: "cancelled" },
  { day: -1, time: "11:00", staff: 0, service: "haircut", client: 1, status: "completed", method: "cash" },
  { day: -1, time: "17:00", staff: 1, service: "massage", client: 3, status: "completed", method: "upi" },
  { day: 0, time: "10:00", staff: 0, service: "haircut", client: 4, status: "completed", method: "upi" },
  { day: 0, time: "12:30", staff: 1, service: "facial", client: 5, status: "confirmed" },
  { day: 0, time: "15:00", staff: 0, service: "manicure", client: 6, status: "booked" },
  { day: 0, time: "17:30", staff: 1, service: "haircut", client: 7, status: "booked" },
  { day: 1, time: "11:00", staff: 0, service: "facial", client: 0, status: "confirmed" },
  { day: 1, time: "14:00", staff: 1, service: "massage", client: 1, status: "booked" },
  { day: 2, time: "10:30", staff: 0, service: "bridal", client: 2, status: "booked" },
  { day: 3, time: "16:00", staff: 1, service: "haircut", client: 3, status: "booked" },
];

export type DemoAppointment = {
  staffIndex: number;
  serviceKey: ServiceKey;
  clientIndex: number;
  starts_at: string;
  ends_at: string;
  status: Plan["status"];
  source: "walk_in" | "phone";
  price: number;
  paid: boolean;
  payment_method: string | null;
};

/**
 * Sample bookings spread across the past week and the coming days. Walk-in and phone sources are used so
 * no notification or email is triggered. Today's bookings that have not happened yet stay booked or confirmed.
 */
export function buildDemoAppointments(today: string): DemoAppointment[] {
  return PLAN.map((p, i) => {
    const svc = DEMO_SERVICES.find((s) => s.key === p.service)!;
    const start = istToDate(addDays(today, p.day), p.time);
    const end = new Date(start.getTime() + svc.duration_min * 60_000);
    return {
      staffIndex: p.staff,
      serviceKey: p.service,
      clientIndex: p.client,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      status: p.status,
      source: i % 2 === 0 ? "walk_in" : "phone",
      price: svc.price,
      paid: p.status === "completed",
      payment_method: p.status === "completed" ? (p.method ?? "cash") : null,
    };
  });
}
