"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Alert, Button, Textarea } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { IMAGE_TYPES, resizeImage } from "@/lib/image-resize";
import { openCheckout } from "@/lib/razorpay-checkout";
import { createClient } from "@/lib/supabase/client";
import { resumePayment, verifyPayment } from "../s/[slug]/book/actions";
import { cancelAppointment, submitReview } from "./actions";

export function CancelButton({ id }: { id: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (!confirm(t("account.cancelConfirm"))) return;
          start(async () => {
            const res = await cancelAppointment(id);
            if (res?.error) setError(res.error);
          });
        }}
      >
        {pending ? t("account.cancelling") : t("account.cancel")}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Re-opens Razorpay Checkout for a booking whose 15-minute payment hold is still running. */
export function PayNowButton({ id, label }: { id: string; label: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await resumePayment(id);
            if (!res.ok) {
              setError(res.error);
              router.refresh();
              return;
            }
            await openCheckout(res.payment, {
              onSuccess: async (r) => {
                const v = await verifyPayment({ appointmentId: id, orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
                if (v.ok) router.push(`/account?booked=${id}`);
                else setError(v.error);
                router.refresh();
              },
              onDismiss: () => undefined,
              onFailed: setError,
            });
          })
        }
      >
        {pending ? t("account.opening") : label}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function ReviewForm({ appointmentId, businessId, userId }: { appointmentId: string; businessId: string; userId: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(submitReview, undefined);
  const [rating, setRating] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, 3 - photos.length)) {
        if (!IMAGE_TYPES.includes(file.type)) throw new Error(t("review.photoType"));
        const blob = await resizeImage(file, 1280, 0.8);
        const path = `${userId}/${appointmentId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`;
        const up = await supabase.storage.from("review-photos").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (up.error) throw up.error;
        added.push(supabase.storage.from("review-photos").getPublicUrl(path).data.publicUrl);
      }
      setPhotos((p) => [...p, ...added].slice(0, 3));
    } catch (e) {
      setPhotoError(e instanceof Error && e.message === t("review.photoType") ? e.message : t("review.photoError"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} className="mt-4 space-y-2 rounded-xl bg-neutral-50 p-3">
      <input type="hidden" name="appointment_id" value={appointmentId} />
      <input type="hidden" name="business_id" value={businessId} />
      <input type="hidden" name="rating" value={rating} />
      <input type="hidden" name="photos" value={JSON.stringify(photos)} />
      <p className="text-sm font-medium">{t("review.how")}</p>
      <div className="-ml-1 flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} className={`p-1 text-3xl leading-none sm:text-2xl ${n <= rating ? "text-amber-500" : "text-neutral-300"}`} aria-label={t("review.stars", { n })}>
            ★
          </button>
        ))}
      </div>
      <Textarea name="comment" placeholder={t("review.commentPh")} maxLength={1000} />
      <div>
        {photos.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-2">
            {photos.map((u) => (
              <li key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="h-16 w-16 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((x) => x !== u))}
                  aria-label={t("review.photoRemove")}
                  className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-neutral-900 text-xs text-white"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        {photos.length < 3 && (
          <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-neutral-300 bg-white px-3 text-sm font-medium hover:bg-neutral-50 has-[:disabled]:opacity-50">
            {uploading ? t("review.photoUploading") : t("review.photoAdd")}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={uploading} onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
          </label>
        )}
        {photoError && <p className="mt-1 text-sm text-red-600">{photoError}</p>}
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      <Button size="sm" disabled={pending || uploading || rating === 0}>
        {t("review.submit")}
      </Button>
    </form>
  );
}
