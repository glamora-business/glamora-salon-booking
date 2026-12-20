# Google sign-in setup

The "Continue with Google" button is already in the app (`apps/web/src/app/(auth)/auth-form.tsx`). It works as soon as Google and Supabase are configured. No code or environment variable is needed in Vercel.

You need: a Google account, access to the Supabase project, and the final website address.

## 1. Google Cloud: consent screen

1. Open <https://console.cloud.google.com> and create a project, for example "Glamora".
2. Go to **APIs & Services, OAuth consent screen** (shown as **Google Auth Platform** in newer consoles).
3. Choose **External** and fill in:
   - App name and support email
   - App logo (optional, but it makes the screen look trustworthy)
   - **Authorized domains**: your domain, for example `glamora.in` (add `supabase.co` too)
   - Links to your privacy policy `https://YOUR-DOMAIN/legal/privacy` and terms `https://YOUR-DOMAIN/legal/terms`
   - Developer contact email
4. Scopes: only the defaults (`email`, `profile`, `openid`) are needed.
5. While the app is in **Testing**, only the test users you add can sign in. Click **Publish app** when you are ready for everyone. Basic scopes do not need Google's verification review.

## 2. Google Cloud: OAuth client

1. **Credentials, Create credentials, OAuth client ID, Web application**.
2. **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://YOUR-DOMAIN` (and the Vercel address while testing)
3. **Authorized redirect URIs** (exactly one, from Supabase):
   - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
   - The project reference is in Supabase under **Project Settings, General**.
4. Create. Copy the **Client ID** and **Client secret**.

## 3. Supabase

1. **Authentication, Sign In / Providers, Google**: switch it on and paste the Client ID and secret. Save.
2. **Authentication, URL Configuration**:
   - **Site URL**: `https://YOUR-DOMAIN`
   - **Redirect URLs**: add `https://YOUR-DOMAIN/auth/callback` and `http://localhost:3000/auth/callback` (add `https://*.vercel.app/auth/callback` only if you want preview deployments to work).

## 4. Test

1. Open the live site in a private window and click **Continue with Google**.
2. Pick an account. You should land back on the site, signed in.
3. Check **Authentication, Users** in Supabase: the new user is listed with provider `google`.

## If it fails

| Message | Cause |
|---|---|
| `redirect_uri_mismatch` | The redirect URI in Google Cloud is not exactly the Supabase callback address above. |
| "Access blocked: app has not completed verification" or "not a test user" | The consent screen is still in Testing. Add the user as a test user or publish the app. |
| Back on the login page with an error in the address | The site's `/auth/callback` address is missing from Supabase **Redirect URLs**. |
| Signed in but the wrong page opens | Check the Site URL in Supabase. |

## Keep it safe

The Client secret goes only into Supabase. Never put it in the repository, in chat, or in Vercel.
