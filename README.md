<div align="center">

<img src="docs/assets/banner.svg" alt="Glamora: book local beauty and wellness. Salon software and a booking marketplace for India." width="100%">

<br>

[![CI](https://github.com/glamora-business/glamora-salon-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/glamora-business/glamora-salon-booking/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-a93fb5)

**[Live site](https://glamora-salon-booking-web.vercel.app)** ·
**[Demo video (English)](https://glamora-salon-booking-web.vercel.app/videos/glamora-demo-en.mp4)** ·
**[डेमो वीडियो (हिन्दी)](https://glamora-salon-booking-web.vercel.app/videos/glamora-demo-hi.mp4)** ·
**[Setup guide](SETUP.md)** ·
**[Contributing](CONTRIBUTING.md)** ·
**[Security](SECURITY.md)**

</div>

<img src="docs/assets/divider.svg" alt="" width="100%">

## What is Glamora?

Glamora has two sides that feed each other:

- **A marketplace** where customers in India find a salon, spa or barber, see real availability, and book in a few taps, in English or Hindi.
- **Salon software** where owners run the whole business from one dashboard (calendar, clients, staff, cash, stock, invoices, reports) for a flat monthly price with **no commission** on bookings.

<table>
  <tr>
    <td width="68%"><img src="docs/assets/home.webp" alt="Glamora home page with search and the hero photo"></td>
    <td width="32%"><img src="docs/assets/phone-home.webp" alt="Glamora home page on a phone"></td>
  </tr>
</table>

## Watch the demo

Two-minute walkthroughs of the whole product, from a customer booking to the salon dashboard (voice-over is AI generated, screens use sample data):

- [English demo video](https://glamora-salon-booking-web.vercel.app/videos/glamora-demo-en.mp4)
- [हिन्दी डेमो वीडियो](https://glamora-salon-booking-web.vercel.app/videos/glamora-demo-hi.mp4)

## What you get

### For customers
- Search salons by service or city, with filters for rating and price, sorting (including nearest) and treatment suggestions. Sponsored listings are clearly labelled.
- Live availability and a 4-step booking flow, with optional online payment (deposit or full).
- A salon page with photos, team, reviews, opening hours, and a sticky Book / Share / Directions bar on phones.
- An account area to view and cancel bookings, see receipts, earn rewards and referrals, and leave reviews.
- English and Hindi, light and dark mode, an installable app (PWA) with an offline page, and an AI Beauty Guide.
- In-app notifications, email confirmations and reminders, and optional WhatsApp messages.

### For salons
- **Today** home screen: what needs attention, the day's bookings and money at a glance. Demo mode fills a new salon with clearly marked sample data that can be removed again.
- Team calendar (day and week), walk-in and phone bookings, rescheduling, and checkout with cash, UPI or card.
- Client CRM with CSV import, services and prices, staff working hours and time off, offers and promo codes.
- Daily **cash close**, expenses, **staff pay** with commission (CSV export), and **inventory** with low-stock alerts.
- **Team roles** (owner, manager, receptionist, stylist) with an **activity log** of who changed what.
- GST invoices, payment history, refunds, and revenue reports.
- A public booking page listed on the marketplace, a **Share** page with a QR poster and Instagram bio, review requests after each visit, and paid featured placement.
- A 14-day free trial, then a monthly subscription through Razorpay.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/business.webp" alt="Glamora for business landing page"></td>
    <td width="50%"><img src="docs/assets/pricing.webp" alt="Pricing page with the savings calculator"></td>
  </tr>
</table>

<details>
<summary><b>More on phones</b></summary>
<br>
<table>
  <tr>
    <td><img src="docs/assets/phone-business.webp" alt="For-business page on a phone" width="260"></td>
    <td><img src="docs/assets/phone-pricing.webp" alt="Pricing page on a phone" width="260"></td>
  </tr>
</table>
</details>

## How it fits together

```mermaid
flowchart LR
  C([Customer]) --> W
  S([Salon team]) --> W
  subgraph Vercel
    W[Next.js app<br/>marketplace, account, dashboard]
    J[[Cron jobs<br/>reminders, review requests, refunds]]
  end
  W <--> DB[(Supabase<br/>Postgres, Auth, Storage, Realtime<br/>Row Level Security)]
  J --> DB
  W --> P[Razorpay<br/>payments, subscriptions]
  P -. webhooks .-> W
  W --> E[Resend<br/>email]
  W -. optional .-> WA[WhatsApp Cloud API]
```

The booking rules live in Postgres, not in the browser:

```mermaid
sequenceDiagram
  participant U as Customer
  participant A as Next.js app
  participant D as Postgres
  participant R as Razorpay
  U->>A: Pick service, time, staff
  A->>D: get_available_slots
  D-->>A: Free slots
  U->>A: Confirm (optionally pay)
  A->>D: book_appointment / start_paid_booking
  Note over D: A constraint makes a double booking impossible
  opt Online payment
    A->>R: Create order
    R-->>A: Signed payment result
    A->>D: Verify signature, confirm booking
  end
  A-->>U: Confirmation, email and receipt
```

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
packages/core/     Shared types, validation (zod), IST time and rupee formatting, pure business rules, unit tests
packages/db/       Shared Supabase queries (search, salon, slots, booking)
supabase/          Migrations, security rules, booking functions, demo seed data
docs/              Setup guides (Google sign-in, WhatsApp) and README assets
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

The full step-by-step guide is in **[SETUP.md](SETUP.md)**, with detailed walk-throughs for **[Google sign-in](docs/google-sign-in.md)** and **[WhatsApp messages](docs/whatsapp-setup.md)**. In short:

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

## Roadmap

Built: marketplace and booking, dashboard, payments, invoices, team roles, cash, stock, staff pay, demo mode, QR share kit, English and Hindi.

Next, in rough order:
- Gift cards, packages and memberships ([#15](https://github.com/glamora-business/glamora-salon-booking/issues/15))
- "Open now" and gender filters, and a measured mobile performance budget ([#18](https://github.com/glamora-business/glamora-salon-booking/issues/18))
- Going live with real credentials: custom domain, verified email domain, WhatsApp templates and Razorpay live mode (see the [setup guide](SETUP.md))

## Team

<table>
  <tr>
    <td align="center" width="200"><a href="https://github.com/Swati89923"><img src="https://github.com/Swati89923.png?size=120" width="96" alt="Swati"><br><b>Swati</b></a><br><sub>@Swati89923</sub></td>
    <td align="center" width="200"><a href="https://github.com/MonisRepos"><img src="https://github.com/MonisRepos.png?size=120" width="96" alt="Monis"><br><b>Monis</b></a><br><sub>@MonisRepos</sub></td>
    <td align="center" width="200"><a href="https://github.com/Aradhya6394"><img src="https://github.com/Aradhya6394.png?size=120" width="96" alt="Aradhya"><br><b>Aradhya</b></a><br><sub>@Aradhya6394</sub></td>
  </tr>
</table>

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, branch naming and pull request rules. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in public issues.

## Admin dashboard (Glamora team)

`/admin` is the back office for the Glamora team: overview numbers, all salons (suspend, extend trial, override status), users (disable or enable), the support inbox, featured listings and payment events, review moderation, and an audit log of every admin action.

Nobody can become an admin from the website. After running the migrations, promote an account in the Supabase SQL editor:

```sql
update profiles set platform_role = 'super_admin' where email = 'you@example.com';  -- or 'support' (Users, Support, Reviews only)
```
