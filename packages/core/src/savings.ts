/** Share of missed appointments we assume reminders win back. It is an assumption, shown as such on the page. */
export const REMINDER_RECOVERY_RATE = 0.4;

export const SAVINGS_LIMITS = {
  noShows: { min: 0, max: 500 },
  ticket: { min: 0, max: 50000 },
  bookings: { min: 0, max: 5000 },
  commission: { min: 0, max: 50 },
} as const;

export type SavingsInput = {
  /** Appointments a month where the customer did not turn up. */
  noShowsPerMonth: number;
  /** Average bill in rupees. */
  averageTicket: number;
  /** Bookings a month that come through an app that charges commission. */
  commissionedBookings: number;
  /** Commission that app charges, in percent. */
  commissionPercent: number;
  /** Monthly plan price in rupees. */
  planPrice: number;
};

export type SavingsEstimate = {
  recoveredFromNoShows: number;
  commissionSaved: number;
  totalSaved: number;
  /** Total saved minus the plan price; can be negative. */
  netGain: number;
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Rough monthly estimate for the pricing page. Inputs are clamped so odd typing cannot produce odd numbers. */
export function estimateSavings(input: SavingsInput): SavingsEstimate {
  const noShows = clamp(input.noShowsPerMonth, SAVINGS_LIMITS.noShows.min, SAVINGS_LIMITS.noShows.max);
  const ticket = clamp(input.averageTicket, SAVINGS_LIMITS.ticket.min, SAVINGS_LIMITS.ticket.max);
  const bookings = clamp(input.commissionedBookings, SAVINGS_LIMITS.bookings.min, SAVINGS_LIMITS.bookings.max);
  const commission = clamp(input.commissionPercent, SAVINGS_LIMITS.commission.min, SAVINGS_LIMITS.commission.max);
  const recoveredFromNoShows = Math.round(noShows * ticket * REMINDER_RECOVERY_RATE);
  const commissionSaved = Math.round((bookings * ticket * commission) / 100);
  const totalSaved = recoveredFromNoShows + commissionSaved;
  return { recoveredFromNoShows, commissionSaved, totalSaved, netGain: totalSaved - Math.max(0, input.planPrice) };
}
