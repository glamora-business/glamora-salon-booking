"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/provider";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { requestCallback } from "./actions";

export function CallbackForm({ cities }: { cities: readonly string[] }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(requestCallback, undefined);
  if (state?.ok) {
    return <Alert tone="green">{t("fb.form.thanks")}</Alert>;
  }
  return (
    <form action={action} className="space-y-4 text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("fb.form.name")}>
          <Input name="name" required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label={t("fb.form.salon")}>
          <Input name="salon_name" required minLength={2} maxLength={120} autoComplete="organization" />
        </Field>
        <Field label={t("fb.form.city")}>
          <Select name="city" required defaultValue="">
            <option value="" disabled>
              {t("fb.form.selectCity")}
            </option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="Other">{t("fb.form.other")}</option>
          </Select>
        </Field>
        <Field label={t("fb.form.phone")} hint={t("fb.form.phoneHint")}>
          <Input name="phone" type="tel" inputMode="numeric" required autoComplete="tel" placeholder="98765 43210" />
        </Field>
      </div>
      <Field label={t("fb.form.message")}>
        <Textarea name="message" maxLength={500} rows={3} />
      </Field>
      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <p className="text-xs text-neutral-500">{t("fb.form.privacy", { name: "Glamora" })}</p>
      <Button size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? t("fb.form.sending") : t("fb.form.submit")}
      </Button>
    </form>
  );
}
