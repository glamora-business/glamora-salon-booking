"use client";

import { useActionState } from "react";
import { Alert, Button, Textarea } from "@/components/ui";
import { replyToReview } from "./actions";

export function ReplyForm({ reviewId, current }: { reviewId: string; current: string | null }) {
  const [state, action, pending] = useActionState(replyToReview, undefined);
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="review_id" value={reviewId} />
      <Textarea name="reply" defaultValue={current ?? ""} rows={2} maxLength={1000} placeholder="Write a public reply. Be polite and keep it short." aria-label="Public reply" />
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <div className="flex items-center gap-3">
        <Button size="sm" disabled={pending}>
          {pending ? "Saving…" : current ? "Update reply" : "Post reply"}
        </Button>
        {current && <span className="text-xs text-neutral-500">Clear the text and save to remove your reply.</span>}
      </div>
    </form>
  );
}
