"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(params.get("error"));
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email")).trim();

    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });
    setLoading(false);

    // Don't reveal whether an account exists for this email: only surface rate-limit or network errors.
    if (error && (error.status === 429 || /rate limit|fetch/i.test(error.message))) {
      setError(
        error.status === 429 || /rate limit/i.test(error.message)
          ? "Too many requests. Please wait a few minutes and try again."
          : "Could not reach the server. Check your connection and try again.",
      );
      return;
    }
    setSent(true);
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight">Forgot your password?</h1>
      <p className="mt-2 text-sm text-neutral-500">Enter your email and we&apos;ll send you a link to set a new one.</p>

      {sent ? (
        <div className="mt-8 space-y-4">
          <Alert tone="green">
            If an account exists for that email, a reset link is on its way. Open it in this same browser. The link expires after a while.
          </Alert>
          <Button variant="outline" size="lg" className="w-full" type="button" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="email" />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button size="lg" className="w-full" disabled={loading}>
            {loading ? "Please wait…" : "Send reset link"}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-neutral-500">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand-700">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
