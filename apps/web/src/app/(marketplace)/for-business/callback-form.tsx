"use client";

import { useActionState } from "react";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { requestCallback } from "./actions";

export function CallbackForm({ cities }: { cities: readonly string[] }) {
  const [state, action, pending] = useActionState(requestCallback, undefined);
  if (state?.ok) {
    return <Alert tone="green">Thank you! We will call or WhatsApp you soon, usually within one working day.</Alert>;
  }
  return (
    <form action={action} className="space-y-4 text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name">
          <Input name="name" required minLength={2} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Salon name">
          <Input name="salon_name" required minLength={2} maxLength={120} autoComplete="organization" />
        </Field>
        <Field label="City">
          <Select name="city" required defaultValue="">
            <option value="" disabled>
              Select your city
            </option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="Other">Other</option>
          </Select>
        </Field>
        <Field label="Mobile number" hint="10-digit Indian number">
          <Input name="phone" type="tel" inputMode="numeric" required autoComplete="tel" placeholder="98765 43210" />
        </Field>
      </div>
      <Field label="Anything we should know? (optional)">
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
      <p className="text-xs text-neutral-500">We will only use your details to contact you about {`Glamora`}. No spam.</p>
      <Button size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Request a callback"}
      </Button>
    </form>
  );
}
