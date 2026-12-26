# Glamora: go-live setup guide

Everything runs locally already. These steps connect the **real** services so you can launch and take payments.
Do them in order. Expect about 1–2 hours, plus Razorpay KYC review time.

> **Use one company login for every service below** (e.g. `glamora@gmail.com`), not a personal email. Create it first, turn on 2-step verification, and sign up to Supabase, Google Cloud, GitHub, Vercel, Resend and Razorpay with it (use "Continue with Google" where offered). Set `site.supportEmail` in `apps/web/src/config/site.ts` to the same address.

| Step | Service | Cost to start | What it does |
|---|---|---|---|
| 1 | Supabase | Free | Database, login (Google + email), photo storage |
| 2 | Google Cloud | Free | "Continue with Google" button |
| 3 | GitHub + Vercel | Free | Hosting your website |
| 4 | Resend | Free (3,000 emails/mo) | Booking confirmations and reminders |
| 5 | Razorpay | 2% per transaction | Monthly subscriptions from salons |
| 6 | Domain (e.g. glamora.in) | ~₹800/yr | Your own web address |

---

## 0. Run it locally (already working)

Needs Docker Desktop running.

```bash
npm install
npx supabase start          # local database + auth, loads demo data
npm run dev                 # http://localhost:3000
```

Demo logins (local only, password `demo1234`):
- `owner@glamora.test`: salon owner dashboard (Glow Studio)
- `customer@glamora.test`: customer with past bookings

Local database admin UI: http://127.0.0.1:54323 · Local email inbox: http://127.0.0.1:54324

Reset local data any time: `npx supabase db reset`

---

## 1. Supabase (production database)

1. Sign up at https://supabase.com → **New project**. Choose region **Mumbai (ap-south-1)**. Save the database password.
2. Push the schema from this folder:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF   # ref is in the project URL
   npx supabase db push
   ```
   (Don't run `seed.sql` on production. It creates demo accounts.)
3. **Project Settings → API Keys**: copy the `Project URL`, the **anon** key and the **service_role** key (open the **Legacy anon, service_role API keys** tab). You'll paste them into Vercel in step 3.
   - The anon key (or the newer `sb_publishable_...` key) is public and goes into `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - The service_role key (or a newer `sb_secret_...` key) is **secret** and goes only into `SUPABASE_SERVICE_ROLE_KEY`.
   - Never paste a secret key into a `NEXT_PUBLIC_` variable. It would be shipped to every visitor's browser, and Supabase answers browser requests made with a secret key with `401`. If that happens, create a new secret key, delete the leaked one, and redeploy.
4. **Authentication → URL Configuration**:
   - Site URL: `https://YOUR-DOMAIN` (use the Vercel URL until you have a domain)
   - Redirect URLs: add `http://localhost:3000/**`, `https://YOUR-DOMAIN/**`, `https://*.vercel.app/**`
   The password-reset link lands on `/auth/callback?next=/reset-password`, so it is covered by the `/**` entries above.
   Customise the **Reset Password** email template under Authentication → Emails if you want Glamora branding.
5. **Authentication → Emails → SMTP Settings**: after step 4 (Resend), enable custom SMTP:
   host `smtp.resend.com`, port `465`, user `resend`, password = your Resend API key, sender `no-reply@YOUR-DOMAIN`.
   (Supabase's built-in email only sends a few emails per hour. Without this, signup confirmation emails will fail at launch.)

## 2. Google login

1. Go to https://console.cloud.google.com → create project "Glamora".
2. **APIs & Services → OAuth consent screen**: External, app name, support email, logo, your domain under *Authorized domains*, links to `/legal/privacy` and `/legal/terms`. **Publish app** when ready.
3. **Credentials → Create credentials → OAuth client ID → Web application**:
   - Authorized JavaScript origins: `http://localhost:3000`, `https://YOUR-DOMAIN`
   - Authorized redirect URIs: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. Copy the Client ID and Client secret → Supabase **Authentication → Sign In / Providers → Google** → enable and paste.

Test: on your deployed site, click **Continue with Google**. A longer step-by-step with troubleshooting is in [docs/google-sign-in.md](docs/google-sign-in.md).

## 3. Deploy on Vercel

1. Create a GitHub repo and push this folder:
   ```bash
   git add -A && git commit -m "Glamora MVP"
   git remote add origin https://github.com/YOU/glamora.git
   git push -u origin main
   ```
2. https://vercel.com → **Add New Project** → import the repo.
   - **Root Directory: `apps/web`** (Vercel detects the npm workspace automatically)
   - Framework: Next.js
3. **Environment Variables**: add everything from `apps/web/.env.example` with real values.
   `NEXT_PUBLIC_SITE_URL` = your Vercel/domain URL. `CRON_SECRET` = any long random string.
   - In the Vercel form, choose **Config** for `NEXT_PUBLIC_*` variables (they are public by design) and **Secret** for everything else. A saved Secret cannot be switched to Config later; remove it and add it again.
   - Add each variable to **Production** (and **Preview** if you use preview deployments).
   - Environment variables are read at build time. After adding or changing any of them, **redeploy with "Use existing Build Cache" unchecked**.
4. Deploy. The daily reminder job (`vercel.json`) runs at 9:00 am IST automatically.
5. **Settings → Domains**: add your domain and follow the DNS instructions.

## 4. Resend (emails)

1. https://resend.com → sign up → **Domains → Add domain** → add the DNS records it shows → wait for "Verified".
2. **API Keys → Create** → put it in Vercel as `RESEND_API_KEY`, and set `EMAIL_FROM="Glamora <bookings@YOUR-DOMAIN>"`.
3. Use the same key for Supabase SMTP (step 1.5).

## 5. Razorpay (get paid)

1. Sign up at https://dashboard.razorpay.com. You can test immediately in **Test Mode**.
2. **Subscriptions → Plans → Create plan**, one for each row below (add 18% GST to the amount if you're GST-registered, e.g. ₹999 becomes ₹1,179). Copy each `plan_...` id into its variable:

   | Plan | Billing period | Amount | Variable |
   |---|---|---|---|
   | Pro | every 1 month | ₹999 | `RAZORPAY_PLAN_ID` |
   | Pro | every 1 year | ₹9,999 | `RAZORPAY_PLAN_ID_PRO_YEARLY` |
   | Starter | every 1 month | ₹499 | `RAZORPAY_PLAN_ID_STARTER_MONTHLY` |
   | Starter | every 1 year | ₹4,999 | `RAZORPAY_PLAN_ID_STARTER_YEARLY` |
   | Launch offer (Pro) | every 1 month | ₹699 | `RAZORPAY_PLAN_ID_FOUNDING` (optional; first 50 salons, 12 months) |
3. **Account & Settings → API Keys → Generate**: `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
4. **Account & Settings → Webhooks → Add**:
   - URL: `https://YOUR-DOMAIN/api/razorpay/webhook`
   - Secret: choose one → `RAZORPAY_WEBHOOK_SECRET`
   - Events: `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.completed`, `subscription.resumed`
   - For customer booking payments also tick `payment.captured` and `order.paid` (the webhook confirms a booking if the customer closes the tab right after paying)
5. Test: log in as an owner → **Billing → Subscribe**. Use Razorpay's test card (https://razorpay.com/docs/payments/payments/test-card-details/) → status becomes **Active**.
6. **Customer booking payments (optional)**: the same API keys are used. Apply migration `20261204000000_payments.sql`, then in a salon's dashboard open **Payments** and choose *deposit* or *full amount*. Test with a test card: the booking is held for 15 minutes, confirmed after payment, and refunded automatically if cancelled. A daily cron (`/api/cron/refunds`, protected by `CRON_SECRET`) retries failed refunds. Money lands in the platform's Razorpay account; paying salons out is a manual process until Razorpay Route is set up.
7. **Go live**: complete KYC (PAN, bank account, business proof). Razorpay checks your website has Terms, Privacy, Refund and Contact pages: they're at `/legal/terms`, `/legal/privacy`, `/legal/refunds`, `/legal/contact`. **Edit the placeholders in `apps/web/src/app/(marketplace)/legal/[page]/page.tsx` first.** Then switch to Live Mode, create the plan again in live mode and swap in the live keys in Vercel.

## WhatsApp confirmations and reminders (optional)

Customers who tick "WhatsApp updates" on their account page get booking confirmations and reminders on WhatsApp, in addition to email. Without these settings nothing changes (email only).

1. Create a Meta Business account and a WhatsApp Business app at https://developers.facebook.com, add a phone number and complete business verification.
2. Create two **message templates** (category *Utility*) with four body variables: `{{1}}` customer name, `{{2}}` service, `{{3}}` salon, `{{4}}` date and time. Example: "Hi {{1}}, your {{2}} at {{3}} is confirmed for {{4}}." Wait for Meta to approve them.
3. Set in Vercel: `WHATSAPP_TOKEN` (permanent system-user token), `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_CONFIRMATION`, `WHATSAPP_TEMPLATE_REMINDER` (the template names), `WHATSAPP_TEMPLATE_LANG` (e.g. `en`).
4. Delivery receipts (optional): in the Meta app, WhatsApp, Configuration, set the webhook URL to `https://YOUR-DOMAIN/api/whatsapp/webhook`, verify token = `WHATSAPP_VERIFY_TOKEN`, subscribe to `messages`, and set `WHATSAPP_APP_SECRET` (App settings, Basic).
5. Apply migration `20261206000000_whatsapp.sql`. Every attempt is stored in `message_log` (status sent, delivered, read or failed). A longer step-by-step is in [docs/whatsapp-setup.md](docs/whatsapp-setup.md).

## 6. Before your first paying salon

- [ ] Fill in the legal pages (business name, address, grievance officer) and have them reviewed
- [ ] Change `site.supportEmail` and pricing in `apps/web/src/config/site.ts`
- [ ] Register a business entity (sole proprietorship/LLP/Pvt Ltd) and a current bank account for Razorpay
- [ ] GST registration once turnover approaches ₹20 lakh (talk to a CA)
- [ ] Rename the brand: change `site.name` in `config/site.ts` (that is the only place)

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the website locally |
| `npm run build` | Production build (run before pushing) |
| `npm run lint` / `npm run typecheck` | Code checks |
| `npx supabase db reset` | Rebuild local DB with demo data |
| `npx supabase migration new <name>` | Create a new database change |
| `npx supabase db push` | Apply new migrations to production |
