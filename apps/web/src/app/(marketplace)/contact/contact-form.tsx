"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Alert, Button, Field, Input, Textarea } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { sendContactMessage } from "./actions";

const ROLES = [
  { value: "customer", key: "contact.roleCustomer" },
  { value: "owner", key: "contact.roleOwner" },
  { value: "other", key: "contact.roleOther" },
] as const;

export function ContactForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(sendContactMessage, undefined);

  if (state?.ok) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl bg-green-50 p-5 text-green-800 ring-1 ring-green-200">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p className="text-sm font-medium">{t("contact.thanks")}</p>
      </div>
    );
  }

  const errors = { name: "contact.errName", contact: "contact.errContact", message: "contact.errMessage", consent: "contact.errConsent", generic: "contact.errGeneric" } as const;

  return (
    <form action={action} className="space-y-4">
      <Field label={t("contact.name")}>
        <Input name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </Field>
      <Field label={t("contact.contact")} hint={t("contact.contactHint")}>
        <Input name="contact" required maxLength={120} autoComplete="email" placeholder={t("contact.contactPh")} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-neutral-800">{t("contact.role")}</legend>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r, i) => (
            <label key={r.value} className="cursor-pointer">
              <input type="radio" name="role" value={r.value} defaultChecked={i === 0} className="peer sr-only" />
              <span className="inline-block rounded-full px-4 py-2 text-sm font-medium text-neutral-700 ring-1 ring-neutral-300 transition-colors peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600">
                {t(r.key)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={t("contact.message")}>
        <Textarea name="message" required minLength={10} maxLength={1000} rows={5} />
      </Field>
      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="flex items-start gap-3 text-sm text-neutral-600">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-brand-600" />
        <span>{t("contact.consent")}</span>
      </label>
      {state?.error && <Alert>{t(errors[state.error])}</Alert>}
      <Button size="lg" disabled={pending} className="w-full">
        {pending ? t("contact.sending") : t("contact.send")}
      </Button>
    </form>
  );
}
