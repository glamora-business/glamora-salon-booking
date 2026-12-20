# WhatsApp confirmations and reminders setup

The code is ready (`apps/web/src/lib/whatsapp.ts`, `whatsapp-notify.ts` and the webhook at `/api/whatsapp/webhook`). Customers who tick "WhatsApp updates" on their account page get booking confirmations and reminders on WhatsApp in addition to email. Until the settings below exist nothing changes: customers only get email.

Business-started messages on WhatsApp must use templates that Meta has approved, so allow a day or two for approval.

## 1. Meta account and phone number

1. Create a Meta Business account at <https://business.facebook.com> and complete **business verification** (company documents needed).
2. At <https://developers.facebook.com> create an app of type **Business** and add the **WhatsApp** product.
3. Add the number that will send messages. It must not already be registered in the WhatsApp app (or the Business app) on a phone. Verify it by code.
4. Note the **Phone number ID** (WhatsApp, API Setup).

## 2. Message templates

In **WhatsApp Manager, Message templates**, create two templates in the category **Utility**, language English (`en`):

- **Confirmation**, for example name `booking_confirmation`:
  `Hi {{1}}, your {{2}} at {{3}} is confirmed for {{4}}.`
- **Reminder**, for example name `booking_reminder`:
  `Hi {{1}}, a reminder: your {{2}} at {{3}} is on {{4}}.`

The four variables must be in this order: `{{1}}` customer name, `{{2}}` service, `{{3}}` salon, `{{4}}` date and time. Do not add promotional text; Meta will reject it as Utility. Wait until both show **Approved**.

## 3. Access token

1. In Business settings, **Users, System users**, add a system user with the Admin role.
2. Give it your app and the WhatsApp account with full control, then **Generate token** with the permissions `whatsapp_business_messaging` and `whatsapp_business_management`. Choose a token that never expires.
3. Copy it once.

## 4. Vercel environment variables

| Name | Value |
|---|---|
| `WHATSAPP_TOKEN` | the system user token |
| `WHATSAPP_PHONE_NUMBER_ID` | the phone number ID |
| `WHATSAPP_TEMPLATE_CONFIRMATION` | confirmation template name, e.g. `booking_confirmation` |
| `WHATSAPP_TEMPLATE_REMINDER` | reminder template name, e.g. `booking_reminder` |
| `WHATSAPP_TEMPLATE_LANG` | `en` (must match the template language) |

Redeploy after saving. Never paste the token anywhere else.

## 5. Delivery receipts (optional)

In the Meta app, **WhatsApp, Configuration, Webhook**:

1. Callback URL: `https://YOUR-DOMAIN/api/whatsapp/webhook`
2. Verify token: any long random text, also saved in Vercel as `WHATSAPP_VERIFY_TOKEN`
3. Subscribe to the **messages** field.
4. Save the **App secret** (App settings, Basic) in Vercel as `WHATSAPP_APP_SECRET`. Requests without a valid signature are rejected.

## 6. Database

Apply `supabase/migrations/20261206000000_whatsapp.sql` if it is not applied yet. Every attempt is stored in `message_log` with the status sent, delivered, read or failed.

## 7. Test

1. Sign in as a customer with an Indian mobile number, tick **WhatsApp updates** on the account page.
2. Book an appointment. A confirmation should arrive within a minute.
3. If not, look at `message_log` in Supabase for the error text.

## Good to know

- Only Indian mobile numbers are supported for now.
- Each message type is sent once per booking.
- A WhatsApp problem never blocks a booking; the email is still sent.
- Meta charges per conversation. Check current prices in WhatsApp Manager before turning it on for many salons.
