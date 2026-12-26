"use client";

import { useActionState } from "react";
import { Alert, Button } from "@/components/ui";
import { unsubscribe } from "./actions";

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(unsubscribe, undefined);
  if (state?.ok) return <div className="mt-4"><Alert tone="green">Done. You will not get these messages again.</Alert></div>;
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="token" value={token} />
      {state?.error && <Alert>{state.error}</Alert>}
      <Button disabled={pending}>{pending ? "Saving…" : "Yes, stop the messages"}</Button>
    </form>
  );
}
