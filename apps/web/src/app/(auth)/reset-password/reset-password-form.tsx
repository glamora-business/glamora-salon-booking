"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const { t } = useI18n();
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
      setError(t("rp.mismatch"));
      return;
    }

    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setError(
        /same|different/i.test(error.message)
          ? t("rp.same")
          : /expired|session|not authenticated/i.test(error.message)
            ? t("rp.expiredErr")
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

  if (ready === null) return <p className="text-sm text-neutral-500">{t("rp.checking")}</p>;

  if (!ready) {
    return (
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold tracking-tight">{t("rp.expiredTitle")}</h1>
        <div className="mt-6 space-y-4">
          <Alert>{t("rp.expiredText")}</Alert>
          <Link href="/forgot-password" className="block">
            <Button size="lg" className="w-full" type="button">
              {t("rp.requestNew")}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight">{t("rp.title")}</h1>
      <p className="mt-2 text-sm text-neutral-500">{t("rp.sub")}</p>

      {done ? (
        <div className="mt-8">
          <Alert tone="green">{t("rp.done")}</Alert>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Field label={t("rp.newPassword")} hint={t("rp.hint")}>
            <Input name="password" type="password" required minLength={6} autoComplete="new-password" />
          </Field>
          <Field label={t("rp.confirm")}>
            <Input name="confirm" type="password" required minLength={6} autoComplete="new-password" />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button size="lg" className="w-full" disabled={loading}>
            {loading ? t("auth.wait") : t("rp.update")}
          </Button>
        </form>
      )}
    </div>
  );
}
