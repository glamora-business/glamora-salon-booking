"use server";

import { reviewSchema } from "@app/core";
import { addReview, cancelMyAppointment, rescheduleMyAppointment } from "@app/db";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { processPendingRefunds } from "@/lib/refunds";
import { createClient } from "@/lib/supabase/server";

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
  await requireUser();
  if (Number.isNaN(Date.parse(startsAt))) return { error: "Please pick a time." };
  try {
    await rescheduleMyAppointment(await createClient(), id, new Date(startsAt).toISOString());
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/account");
  return { ok: true };
}

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Please choose a rating." };
  try {
    await addReview(await createClient(), {
      businessId: String(form.get("business_id")),
      appointmentId: parsed.data.appointment_id,
      customerId: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment || undefined,
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/account");
  return { ok: true };
}
