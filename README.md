# Glamora

Salon software + booking marketplace for India (in the style of Fresha).

- **Customers** search salons by city or service, see live availability, book in 4 steps, manage and review bookings.
- **Businesses** get a team calendar (day/week), walk-in and phone bookings, checkout (cash/UPI/card), client CRM, services, staff hours and time off, reports, and a public booking page listed on the marketplace.
- **Revenue**: a monthly subscription per salon via Razorpay, after a 14-day free trial.

👉 **To launch, follow [SETUP.md](SETUP.md).**

## Structure

```
apps/web/          Next.js 15 website (marketplace + customer account + business dashboard)
packages/core/     Shared types, validation, IST time and ₹ formatting   ← reused by the mobile app
packages/db/       Shared Supabase queries (search, salon, slots, booking) ← reused by the mobile app
supabase/          Database schema, security rules, booking functions, demo seed
```

The booking rules live in Postgres (`get_available_slots`, `book_appointment`, and a no-double-booking constraint), so the future Expo mobile app (`apps/mobile`) reuses the same backend unchanged.

## Stack

Next.js 15 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Razorpay Subscriptions · Resend · Vercel

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, branch naming and PR rules, and [SECURITY.md](SECURITY.md) to report a vulnerability.
