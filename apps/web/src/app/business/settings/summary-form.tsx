"use client";

import { useActionState } from "react";
import { Alert, Button } from "@/components/ui";
import { saveWeeklySummary } from "./summary-actions";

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
