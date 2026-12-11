"use server";

import { reviewSchema } from "@app/core";
import { addReview, cancelMyAppointment } from "@app/db";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { processPendingRefunds } from "@/lib/refunds";
import { toWhatsAppNumber } from "@/lib/whatsapp";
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

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const full_name = String(form.get("full_name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const whatsapp_opt_in = form.get("whatsapp_opt_in") === "on";
  if (full_name.length < 2) return { error: "Please enter your name." };
  if (whatsapp_opt_in && !toWhatsAppNumber(phone)) return { error: "Enter a valid 10-digit Indian mobile number to get WhatsApp updates." };
  const { error } = await (await createClient()).from("profiles").update({ full_name, phone: phone || null, whatsapp_opt_in }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/account");
  return { ok: true };
}
