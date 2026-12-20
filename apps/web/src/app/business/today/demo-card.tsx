"use client";

import { FlaskConical } from "lucide-react";
import { useState, useTransition } from "react";
import { Alert, Button, Card } from "@/components/ui";
import { addDemoData, removeDemoData } from "./demo-actions";

/** Owner only. Offers sample data on a quiet account, and a way to remove it again once it is there. */
export function DemoCard({ hasDemo }: { hasDemo: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: typeof addDemoData) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res?.error) setError(res.error);
    });

  return (
    <Card className="mb-6 flex flex-col gap-3 border-dashed p-4 sm:flex-row sm:items-center sm:p-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
        <FlaskConical className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{hasDemo ? "You are looking at sample data" : "Want to see how it looks with some data?"}</p>
        <p className="text-sm text-neutral-600">
          {hasDemo ? 'Everything marked "(Demo)" is made up. Remove it before you start using Glamora for real. Your own data is never touched.' : "Add sample services, team, clients and bookings. Remove them with one click whenever you like."}
        </p>
        {error && <div className="mt-2"><Alert>{error}</Alert></div>}
      </div>
      <Button
        variant={hasDemo ? "outline" : "primary"}
        disabled={pending}
        onClick={() => (hasDemo ? confirm("Remove all sample data? Your real data stays.") && run(removeDemoData) : run(addDemoData))}
      >
        {pending ? "Working…" : hasDemo ? "Remove sample data" : "Add sample data"}
      </Button>
    </Card>
  );
}
