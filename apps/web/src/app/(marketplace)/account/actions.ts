"use server";

import { reviewSchema } from "@app/core";
import { addReview, cancelMyAppointment, rescheduleMyAppointment } from "@app/db";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { processPendingRefunds } from "@/lib/refunds";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/i18n/server";

export type ActionState = { error?: string; ok?: boolean } | undefined;

export async function cancelAppointment(id: string): Promise<ActionState> {
  await requireUser();
  try {
    await cancelMyAppointment(await createClient(), id);
    // A paid booking is queued for refund by the database; send the money back right away.
    await processPendingRefunds(id).catch((e) => console.error("refund failed", e));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/account");
  return { ok: true };
}

export async function rescheduleAppointment(id: string, startsAt: string): Promise<ActionState> {
  const t = await getT();
  await requireUser();
  if (Number.isNaN(Date.parse(startsAt))) return { error: t("err.pickTime") };
  try {
    await rescheduleMyAppointment(await createClient(), id, new Date(startsAt).toISOString());
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/account");
  return { ok: true };
}

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const t = await getT();
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: t("err.chooseRating") };
  // Photos were uploaded by the browser into the customer's own folder; only accept URLs from there.
  let photos: string[] = [];
  try {
    const raw = JSON.parse(String(form.get("photos") ?? "[]"));
    const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/review-photos/${user.id}/`;
    if (Array.isArray(raw)) photos = raw.filter((u): u is string => typeof u === "string" && u.startsWith(prefix) && !u.slice(prefix.length).includes("..")).slice(0, 3);
  } catch {
    photos = [];
  }
  try {
    await addReview(await createClient(), {
      businessId: String(form.get("business_id")),
      appointmentId: parsed.data.appointment_id,
      customerId: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment || undefined,
      photos,
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/account");
  return { ok: true };
}
