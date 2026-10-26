"use client";

import { BUSINESS_CATEGORIES, type Business } from "@app/core";
import { useActionState } from "react";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";
import { site } from "@/config/site";
import { createBusiness, updateBusiness } from "../actions";

export function BusinessForm({ mode, defaults }: { mode: "create" | "edit"; defaults: Partial<Business> }) {
  const [state, action, pending] = useActionState(mode === "create" ? createBusiness : updateBusiness, undefined);
  const d = (k: keyof Business) => (defaults[k] as string | null | undefined) ?? "";

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Business name">
          <Input name="name" defaultValue={d("name")} required placeholder="e.g. Glow Studio" />
        </Field>
        <Field label="Business type">
          <Select name="category" defaultValue={d("category") || BUSINESS_CATEGORIES[0]}>
            {BUSINESS_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Phone">
          <Input name="phone" type="tel" defaultValue={d("phone")} placeholder="+91" />
        </Field>
        <Field label="Email" hint="Booking notifications are sent here">
          <Input name="email" type="email" defaultValue={d("email")} />
        </Field>
      </div>
      <Field label="Street address">
        <Input name="address" defaultValue={d("address")} placeholder="Shop no., building, street" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
        <Field label="Area / locality">
          <Input name="area" defaultValue={d("area")} placeholder="e.g. Koramangala" />
        </Field>
        <Field label="City">
          <Input name="city" defaultValue={d("city")} required list="city-list" />
          <datalist id="city-list">
            {site.cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Pincode">
          <Input name="pincode" defaultValue={d("pincode")} inputMode="numeric" maxLength={6} />
        </Field>
      </div>
      <Field label="About your business">
        <Textarea name="description" defaultValue={d("description")} rows={4} placeholder="What makes your salon special?" />
      </Field>
      {mode === "edit" && (
        <label className="flex items-center gap-3 rounded-xl bg-neutral-50 p-4 text-sm">
          <input type="checkbox" name="is_published" defaultChecked={defaults.is_published ?? true} className="h-4 w-4 accent-brand-600" />
          <span>
            <strong>Show on marketplace & accept online bookings</strong>
            <br />
            <span className="text-neutral-500">Turn off to hide your booking page temporarily.</span>
          </span>
        </label>
      )}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved</Alert>}
      <Button size="lg" disabled={pending}>
        {pending ? "Saving…" : mode === "create" ? "Create business" : "Save changes"}
      </Button>
    </form>
  );
}
