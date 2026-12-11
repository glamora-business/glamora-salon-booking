"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  // null = still checking, false = no recovery session (link missing/expired), true = ready
  const [ready, setReady] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setReady(!!data.user));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setError(
        /same|different/i.test(error.message)
          ? "Your new password must be different from the old one."
          : /expired|session|not authenticated/i.test(error.message)
            ? "This reset link has expired. Please request a new one."
            : error.message,
      );
      setLoading(false);
      return;
    }
    setDone(true);
    setLoading(false);
    // Send them on to the app, already signed in with the new password.
    setTimeout(() => {
      router.push("/account");
      router.refresh();
    }, 1500);
  }

  if (ready === null) return <p className="text-sm text-neutral-500">Checking your reset link…</p>;

  if (!ready) {
    return (
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold tracking-tight">Link expired</h1>
        <div className="mt-6 space-y-4">
          <Alert>This password reset link is invalid, already used, or has expired.</Alert>
          <Link href="/forgot-password" className="block">
            <Button size="lg" className="w-full" type="button">
              Request a new link
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight">Set a new password</h1>
      <p className="mt-2 text-sm text-neutral-500">Choose a password you haven&apos;t used here before.</p>

      {done ? (
        <div className="mt-8">
          <Alert tone="green">Password updated. Taking you to your account…</Alert>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Field label="New password" hint="At least 6 characters">
            <Input name="password" type="password" required minLength={6} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password">
            <Input name="confirm" type="password" required minLength={6} autoComplete="new-password" />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button size="lg" className="w-full" disabled={loading}>
            {loading ? "Please wait…" : "Update password"}
          </Button>
        </form>
      )}
    </div>
  );
}
