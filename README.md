# Glamora

Salon software and a booking marketplace for India. Customers discover and book salons online; salons run their business from one dashboard and pay a monthly subscription.

[![CI](https://github.com/glamora-business/glamora-salon-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/glamora-business/glamora-salon-booking/actions/workflows/ci.yml)

## What you get

### For customers
- Search salons by service or city, with filters for rating and price. Sponsored listings are clearly labelled.
- Live availability and a 4-step booking flow, with optional online payment.
- An account area to view and cancel bookings, see receipts, and leave reviews.
- English and Hindi, light and dark mode, and an installable app (PWA) with an offline page.
- In-app notifications, email confirmations and reminders, and optional WhatsApp messages.

### For salons
- Team calendar (day and week), walk-in and phone bookings, rescheduling, and checkout with cash, UPI or card.
- Client CRM, services and prices, staff working hours and time off, offers and promo codes.
- GST invoices, payment history, refunds, and revenue reports.
- A public booking page that is listed on the marketplace, plus paid featured placement.
- A 14-day free trial, then a monthly subscription through Razorpay.

## Tech stack

| Layer | Technology |
|---|---|
| Web app | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Supabase: Postgres, Auth, Storage, Realtime, Row Level Security |
| Payments | Razorpay (subscriptions and one-time orders) |
| Email and messaging | Resend, WhatsApp Business Cloud API (optional) |
| Hosting | Vercel, with Vercel Cron for scheduled jobs |
| Tooling | Turborepo, npm workspaces, Vitest, ESLint, GitHub Actions |

## Repository layout

```
apps/web/          Next.js website: marketplace, customer account, business dashboard, API routes
packages/core/     Shared types, validation (zod), IST time and rupee formatting, unit tests
packages/db/       Shared Supabase queries (search, salon, slots, booking)
supabase/          Migrations, security rules, booking functions, demo seed data
.github/workflows/ Continuous integration
```

Booking rules live in Postgres (`get_available_slots`, `book_appointment` and a no-double-booking constraint), so a future mobile app can reuse the same backend unchanged.

## Quick start (local)

Requires Node.js 22 and Docker Desktop.

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # then fill in the values (see Configuration)
npx supabase start                              # local database and auth, loads demo data
npm run dev                                     # http://localhost:3000
```

Demo logins (local only, password `demo1234`): `owner@glamora.test` (salon owner) and `customer@glamora.test` (customer).
Reset the local database at any time with `npx supabase db reset`.

## Configuration

Copy [`apps/web/.env.example`](apps/web/.env.example) to `apps/web/.env.local` for local work, or add the same names in Vercel under **Project Settings, Environment Variables**.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | The **public** anon or publishable key only |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only secret key. It bypasses Row Level Security |
| `NEXT_PUBLIC_SITE_URL` | Yes | Absolute links in emails, redirects and the sitemap |
| `CRON_SECRET` | Yes | Authorises the scheduled jobs |
| `RESEND_API_KEY`, `EMAIL_FROM` | Recommended | Transactional email. Without them, emails are only logged |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_PLAN_ID`, `RAZORPAY_WEBHOOK_SECRET` | For payments | Subscriptions, booking payments and refunds |
| `RAZORPAY_PLAN_ID_PRO_YEARLY`, `RAZORPAY_PLAN_ID_STARTER_MONTHLY`, `RAZORPAY_PLAN_ID_STARTER_YEARLY`, `RAZORPAY_PLAN_ID_FOUNDING` | Optional | The other subscription plans (see SETUP.md) |
| `WHATSAPP_*` | Optional | WhatsApp confirmations and reminders |

> **Never put a secret in a `NEXT_PUBLIC_` variable.** Anything with that prefix is shipped to every visitor's browser. The service role key and any `sb_secret_...` key belong only in server-side variables. Supabase rejects secret keys used in a browser, so this mistake shows up as login failures.

## Deploying to production

The full step-by-step guide is in **[SETUP.md](SETUP.md)**. In short:

1. Create a Supabase project and run every file in `supabase/migrations/` in filename order. Do **not** load `supabase/seed.sql` into production; it is demo data.
2. In Supabase **Authentication, URL Configuration**, set the Site URL to your domain and allow `https://your-domain/**` as a redirect URL.
3. Import the repository into Vercel with **Root Directory** set to `apps/web`, add the environment variables above, and deploy.
4. Add the Razorpay webhook `https://your-domain/api/razorpay/webhook` (events `payment.captured`, `order.paid` and the subscription events), and the WhatsApp webhook `https://your-domain/api/whatsapp/webhook` if you use it.
5. After changing an environment variable, **redeploy without the build cache**. Variables are baked in at build time.

Scheduled jobs run on Vercel Cron (see `apps/web/vercel.json`): `/api/cron/reminders` and `/api/cron/refunds`. Both are protected by `CRON_SECRET`.

## Quality and safety

- **CI** runs lint, typecheck, unit tests and a production build on every pull request and every push to `main`.
- **Row Level Security** is enabled on every table. Customers see only their own data and salon staff see only their own salon.
- **Payments** are verified on the server (HMAC-SHA256 signatures), and a daily job retries pending refunds.
- **Security headers** are set on every response. The service worker only handles page navigations, never API traffic or signed-in data, and `sw.js` is always revalidated so updates reach users quickly.
- **Failures are contained.** Unexpected errors show a friendly page with a retry button (English and Hindi) instead of a blank screen, unknown URLs show a proper 404, and a failing widget such as the notification bell is hidden instead of crashing the page.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the website locally |
| `npm run lint` | ESLint across the workspace |
| `npm run typecheck` | TypeScript check across the workspace |
| `npm test` | Unit tests (Vitest) |
| `npm run build` | Production build |
| `npm run db:start` / `npm run db:stop` | Start or stop the local Supabase stack |
| `npm run db:reset` | Recreate the local database and demo data |
| `npm run db:push` | Apply migrations to the linked Supabase project |

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Yellow "Database not connected yet" banner | Supabase variables are missing, or the site was not redeployed after adding them |
| Login or signup fails; console shows `401` or a WebSocket error | A secret key is set in `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Use the anon or publishable key there |
| Password reset link opens the wrong site | Site URL or redirect URLs are not set in Supabase **Authentication, URL Configuration** |
| No emails arrive | `RESEND_API_KEY` is missing, or the sending domain is not verified in Resend |
| A page looks outdated after a deploy | Hard refresh (Ctrl+Shift+R). If it persists, clear the site data once in the browser |

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, branch naming and pull request rules. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in public issues.

## Admin dashboard (Glamora team)

`/admin` is the back office for the Glamora team: overview numbers, all salons (suspend, extend trial, override status), users (disable or enable), the support inbox, featured listings and payment events, review moderation, and an audit log of every admin action.

Nobody can become an admin from the website. After running the migrations, promote an account in the Supabase SQL editor:

```sql
update profiles set platform_role = 'super_admin' where email = 'you@example.com';  -- or 'support' (Users, Support, Reviews only)
```
