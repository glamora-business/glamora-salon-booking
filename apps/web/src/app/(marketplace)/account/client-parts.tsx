"use client";

import { useActionState, useState, useTransition } from "react";
import { Alert, Button, Field, Input, Textarea } from "@/components/ui";
import { cancelAppointment, submitReview, updateProfile } from "./actions";

export function CancelButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!confirm("Cancel this appointment?")) return;
          start(async () => {
            const res = await cancelAppointment(id);
            if (res?.error) setError(res.error);
          });
        }}
      >
        {pending ? "Cancelling…" : "Cancel booking"}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function ReviewForm({ appointmentId, businessId }: { appointmentId: string; businessId: string }) {
  const [state, action, pending] = useActionState(submitReview, undefined);
  const [rating, setRating] = useState(0);
  return (
    <form action={action} className="mt-4 space-y-2 rounded-xl bg-neutral-50 p-3">
      <input type="hidden" name="appointment_id" value={appointmentId} />
      <input type="hidden" name="business_id" value={businessId} />
      <input type="hidden" name="rating" value={rating} />
      <p className="text-sm font-medium">How was your visit?</p>
      <div className="-ml-1 flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} className={`p-1 text-3xl leading-none sm:text-2xl ${n <= rating ? "text-amber-500" : "text-neutral-300"}`} aria-label={`${n} stars`}>
            ★
          </button>
        ))}
      </div>
      <Textarea name="comment" placeholder="Share a few words (optional)" maxLength={1000} />
      {state?.error && <Alert>{state.error}</Alert>}
      <Button size="sm" disabled={pending || rating === 0}>
        Submit review
      </Button>
    </form>
  );
}

export function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="mt-4 space-y-3">
      <Field label="Name">
        <Input name="full_name" defaultValue={fullName} required />
      </Field>
      <Field label="Mobile">
        <Input name="phone" defaultValue={phone} type="tel" />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved</Alert>}
      <Button size="sm" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
