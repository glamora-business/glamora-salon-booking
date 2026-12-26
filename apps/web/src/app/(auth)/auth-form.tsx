"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { normalizeReferralCode, REWARDS_ENABLED } from "@app/core";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { createClient } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { t } = useI18n();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const isBusiness = next.startsWith("/business");
  const ref = normalizeReferralCode(params.get("ref"));
  const [error, setError] = useState<string | null>(params.get("error"));
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");

  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    setLoading(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callbackUrl(),
          data: {
            full_name: String(form.get("full_name")),
            phone: String(form.get("phone") || ""),
            ...(normalizeReferralCode(String(form.get("referral_code") ?? "")) ? { referral_code: normalizeReferralCode(String(form.get("referral_code"))) } : {}),
          },
        },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      if (!data.session) {
        setMessage(t("auth.checkEmail"));
        setLoading(false);
        return;
      }
    }
    router.push(next);
    router.refresh();
  }

  const swapHref = `${mode === "login" ? "/signup" : "/login"}?next=${encodeURIComponent(next)}${ref ? `&ref=${ref}` : ""}`;

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
        {mode === "login" ? t("auth.welcome") : isBusiness ? t("auth.createBusiness") : t("auth.createAccount")}
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        {mode === "login" ? t("auth.loginSub") : isBusiness ? t("auth.businessSub") : t("auth.signupSub")}
      </p>

      <Button variant="outline" size="lg" className="mt-8 w-full" onClick={google} disabled={loading} type="button">
        <GoogleIcon /> {t("auth.google")}
      </Button>

      <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
        <div className="h-px flex-1 bg-neutral-200" /> {t("auth.or")} <div className="h-px flex-1 bg-neutral-200" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "signup" && (
          <>
            <Field label={t("auth.fullName")}>
              <Input name="full_name" required autoComplete="name" autoFocus />
            </Field>
            <Field label={t("auth.mobile")}>
              <Input name="phone" type="tel" placeholder="+91" autoComplete="tel" />
            </Field>
            {!isBusiness && REWARDS_ENABLED && (
              <Field label={t("auth.referral")}>
                <Input name="referral_code" defaultValue={ref ?? ""} maxLength={20} autoCapitalize="characters" />
              </Field>
            )}
          </>
        )}
        <Field label={t("auth.email")}>
          <Input name="email" type="email" required autoComplete="email" autoFocus={mode === "login"} aria-invalid={!!error} />
        </Field>
        <Field label={t("auth.password")} hint={mode === "signup" ? (password.length >= 6 ? t("auth.passwordOk") : t("auth.passwordHint", { n: String(Math.max(0, 6 - password.length)) })) : undefined}>
          <div className="relative">
            <Input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              aria-invalid={!!error}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              aria-pressed={showPassword}
              className="absolute right-1 top-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        {mode === "login" && (
          <div className="-mt-2 text-right">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-700">
              {t("auth.forgot")}
            </Link>
          </div>
        )}
        {error && (
          <div role="alert">
            <Alert>{error}</Alert>
          </div>
        )}
        {message && (
          <div role="status">
            <Alert tone="green">{message}</Alert>
          </div>
        )}
        <Button size="lg" className="w-full" disabled={loading}>
          {loading ? t("auth.wait") : mode === "login" ? t("nav.logIn") : t("auth.createAccount")}
        </Button>
      </form>

      {mode === "signup" && (
        <p className="mt-4 text-center text-xs text-neutral-500">
          {t("auth.agree")}{" "}
          <Link href="/legal/terms" className="underline hover:text-neutral-800">{t("footer.terms")}</Link> &amp;{" "}
          <Link href="/legal/privacy" className="underline hover:text-neutral-800">{t("footer.privacy")}</Link>.
        </p>
      )}

      <p className="mt-6 text-center text-sm text-neutral-600">
        {mode === "login" ? t("auth.newHere") : t("auth.haveAccount")}{" "}
        <Link href={swapHref} className="font-semibold text-brand-700">
          {mode === "login" ? t("nav.signUp") : t("nav.logIn")}
        </Link>
      </p>
    </div>
  );
}
