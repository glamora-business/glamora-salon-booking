import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google OAuth and email-confirmation links land here with a one-time code.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return NextResponse.redirect(`${origin}${failurePath(next)}?error=${encodeURIComponent(failureMessage(next, error.message))}`);
  }
  return NextResponse.redirect(`${origin}${failurePath(next)}?error=${encodeURIComponent(failureMessage(next))}`);
}

// A bad password-reset link should send people back to request a new one, not to the login page.
function failurePath(next: string) {
  return next === "/reset-password" ? "/forgot-password" : "/login";
}

function failureMessage(next: string, detail?: string) {
  if (next === "/reset-password") return "That reset link is invalid or has expired. Request a new one below.";
  return detail ?? "Sign-in link was invalid or expired";
}

/** Only allow same-site relative redirects. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
