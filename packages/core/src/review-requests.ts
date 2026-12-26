/** When to ask a customer for a review: 2 to 48 hours after the visit ended. */
export const REVIEW_REQUEST_MIN_HOURS = 2;
export const REVIEW_REQUEST_MAX_HOURS = 48;

export function reviewRequestWindow(now: Date = new Date()): { from: string; to: string } {
  const h = 3_600_000;
  return { from: new Date(now.getTime() - REVIEW_REQUEST_MAX_HOURS * h).toISOString(), to: new Date(now.getTime() - REVIEW_REQUEST_MIN_HOURS * h).toISOString() };
}

export type ReviewRequestCandidate = {
  status: string;
  ends_at: string;
  customer_id: string | null;
  review_requested_at: string | null;
  is_demo?: boolean;
  business: { review_requests?: boolean | null } | null;
  hasReview: boolean;
  email: string | null;
};

/** "send" when a request should go out, otherwise why not. Anything other than "wait" should be marked as handled. */
export function reviewRequestDecision(c: ReviewRequestCandidate, now: Date = new Date()): "send" | "skip" | "wait" {
  if (c.review_requested_at) return "skip";
  if (c.status !== "completed" || !c.customer_id || c.is_demo) return "skip";
  const ended = new Date(c.ends_at).getTime();
  const hours = (now.getTime() - ended) / 3_600_000;
  if (hours < REVIEW_REQUEST_MIN_HOURS) return "wait";
  if (hours > REVIEW_REQUEST_MAX_HOURS) return "skip";
  if (c.business?.review_requests === false || c.hasReview || !c.email) return "skip";
  return "send";
}
