"use client";

import { OFFER_MAX_LENGTH, WIN_BACK_DAY_OPTIONS } from "@app/core";
import { useActionState } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { saveAudience, saveClientMessages, saveGoogleReview, saveReviewRequests, saveWeeklySummary } from "./summary-actions";

export function SummaryForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(saveWeeklySummary, undefined);
  return (
    <form action={action} className="space-y-3">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" name="weekly_summary" defaultChecked={enabled} className="mt-0.5 h-4 w-4 rounded border-neutral-300" />
        <span>
          Email me a summary every Monday
          <span className="block text-neutral-500">Last week&apos;s sales, visits, new clients and top service.</span>
        </span>
      </label>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function ReviewRequestsForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(saveReviewRequests, undefined);
  return (
    <form action={action} className="space-y-3">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" name="review_requests" defaultChecked={enabled} className="mt-0.5 h-4 w-4 rounded border-neutral-300" />
        <span>
          Ask customers for a review after their visit
          <span className="block text-neutral-500">One email, 2 to 48 hours after a completed visit. Reviews build trust on your salon page.</span>
        </span>
      </label>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function ClientMessagesForm({ winBack, days, winBackOffer, birthday, birthdayOffer }: { winBack: boolean; days: number; winBackOffer: string; birthday: boolean; birthdayOffer: string }) {
  const [state, action, pending] = useActionState(saveClientMessages, undefined);
  return (
    <form action={action} className="space-y-5">
      <div className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="win_back_enabled" defaultChecked={winBack} className="mt-0.5 h-4 w-4 rounded border-neutral-300" />
          <span>
            Win back clients who have not visited for a while
            <span className="block text-neutral-500">One friendly email with a Book link, once per lapse. Never sent to clients who already have a booking.</span>
          </span>
        </label>
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <Field label="After">
            <Select name="win_back_days" defaultValue={String(days)}>
              {WIN_BACK_DAY_OPTIONS.map((d) => (
                <option key={d} value={d}>{d} days</option>
              ))}
            </Select>
          </Field>
          <Field label="Your offer (optional)" hint="For example: 10% off your next visit this month">
            <Input name="win_back_offer" maxLength={OFFER_MAX_LENGTH} defaultValue={winBackOffer} />
          </Field>
        </div>
      </div>
      <div className="space-y-3">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="birthday_enabled" defaultChecked={birthday} className="mt-0.5 h-4 w-4 rounded border-neutral-300" />
          <span>
            Send a birthday email
            <span className="block text-neutral-500">Uses the birthday you add on a client&apos;s page. One email a year.</span>
          </span>
        </label>
        <Field label="Your birthday offer (optional)" hint="For example: a free blow-dry with any colour">
          <Input name="birthday_offer" maxLength={OFFER_MAX_LENGTH} defaultValue={birthdayOffer} />
        </Field>
      </div>
      <p className="text-xs text-neutral-500">Every email has a link to stop these messages, and clients who use it are never messaged again.</p>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function AudienceForm({ audience }: { audience: string }) {
  const [state, action, pending] = useActionState(saveAudience, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field label="Who do you serve?" hint="Customers can filter search by women or men. Choose Everyone if you serve both.">
        <Select name="audience" defaultValue={audience}>
          <option value="everyone">Everyone</option>
          <option value="women">Women only</option>
          <option value="men">Men only</option>
        </Select>
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function GoogleReviewForm({ url }: { url: string }) {
  const [state, action, pending] = useActionState(saveGoogleReview, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field label="Google review link" hint="In Google Business Profile, open Get more reviews and copy the link. Customers will see a Review us on Google link on your page. Leave empty to hide it.">
        <Input name="google_review_url" type="url" inputMode="url" placeholder="https://g.page/r/…/review" defaultValue={url} maxLength={500} />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
