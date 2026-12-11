"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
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
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const isBusiness = next.startsWith("/business");
  const [error, setError] = useState<string | null>(params.get("error"));
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
          data: { full_name: String(form.get("full_name")), phone: String(form.get("phone") || "") },
        },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      if (!data.session) {
        setMessage("Check your email to confirm your account, then continue.");
        setLoading(false);
        return;
      }
    }
    router.push(next);
    router.refresh();
  }

  const swapHref = `${mode === "login" ? "/signup" : "/login"}?next=${encodeURIComponent(next)}`;

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight">
        {mode === "login" ? "Welcome back" : isBusiness ? "Create your business account" : "Create an account"}
      </h1>
      <p className="mt-2 text-sm text-neutral-500">
        {mode === "login"
          ? "Log in to book and manage your appointments."
          : isBusiness
            ? "Start your free trial. No card needed."
            : "Book appointments at the best salons near you."}
      </p>

      <Button variant="outline" size="lg" className="mt-8 w-full" onClick={google} disabled={loading} type="button">
        <GoogleIcon /> Continue with Google
      </Button>

      <div className="my-6 flex items-center gap-3 text-xs text-neutral-400">
        <div className="h-px flex-1 bg-neutral-200" /> OR <div className="h-px flex-1 bg-neutral-200" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "signup" && (
          <>
            <Field label="Full name">
              <Input name="full_name" required autoComplete="name" />
            </Field>
            <Field label="Mobile number">
              <Input name="phone" type="tel" placeholder="+91" autoComplete="tel" />
            </Field>
          </>
        )}
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Password">
          <Input name="password" type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </Field>
        {mode === "login" && (
          <div className="-mt-2 text-right">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-700">
              Forgot password?
            </Link>
          </div>
        )}
        {error && <Alert>{error}</Alert>}
        {message && <Alert tone="green">{message}</Alert>}
        <Button size="lg" className="w-full" disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        {mode === "login" ? "New here?" : "Already have an account?"}{" "}
        <Link href={swapHref} className="font-semibold text-brand-700">
          {mode === "login" ? "Sign up" : "Log in"}
        </Link>
      </p>
    </div>
  );
}
