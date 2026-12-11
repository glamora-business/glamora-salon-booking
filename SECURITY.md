# Security Policy

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems.

Use GitHub's private reporting instead: go to the repository's **Security** tab and choose **Report a vulnerability**. If that is not available, email the maintainers at the support address configured in `apps/web/src/config/site.ts`.

Please include:

- What the problem is and which page or API is affected
- Steps to reproduce
- The impact you expect (for example, access to another user's bookings)

We aim to acknowledge reports within 3 working days and to fix confirmed issues as quickly as possible.

## Handling of secrets

- Secrets (Supabase service role key, Razorpay keys and webhook secret, Resend key) live only in environment variables.
- If a secret is ever committed, rotate it immediately; removing it from git history is not enough.

## Scope

Customer and salon data (bookings, clients, phone numbers, payments) is sensitive. Treat any bug that could expose it as high severity.
