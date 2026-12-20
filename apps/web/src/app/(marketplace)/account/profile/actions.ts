"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "@/i18n";
import { toWhatsAppNumber } from "@/lib/whatsapp";
import { getT } from "@/i18n/server";

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function saveProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const t = await getT();
  const user = await requireUser("/account/profile");
  const full_name = String(form.get("full_name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const genderRaw = String(form.get("gender") ?? "");
  const gender = ["female", "male", "other"].includes(genderRaw) ? genderRaw : null;
  const localeRaw = form.get("preferred_locale");
  const preferred_locale = isLocale(localeRaw) ? localeRaw : null;
  const whatsapp_opt_in = form.get("whatsapp_opt_in") === "on";
  if (full_name.length < 2 || full_name.length > 80) return { error: t("err.name") };
  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) return { error: t("err.phoneValid") };
  if (whatsapp_opt_in && !toWhatsAppNumber(phone)) return { error: t("err.whatsappNumber") };

  const { error } = await (await createClient())
    .from("profiles")
    .update({ full_name, phone: phone || null, gender, preferred_locale, whatsapp_opt_in })
    .eq("id", user.id);
  if (error) return { error: error.message };

  if (preferred_locale) {
    (await cookies()).set(LOCALE_COOKIE, preferred_locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const publicPrefix = (userId: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${userId}/`;

/** Removes every stored photo of this user except `keep` (a file name inside their folder). */
async function cleanFolder(userId: string, keep?: string) {
  const supabase = await createClient();
  const { data } = await supabase.storage.from("avatars").list(userId);
  const stale = (data ?? []).filter((f) => f.name !== keep).map((f) => `${userId}/${f.name}`);
  if (stale.length) await supabase.storage.from("avatars").remove(stale);
}

/** Called after the browser uploaded a photo to the user's own folder. */
export async function saveAvatar(url: string): Promise<ProfileState> {
  const t = await getT();
  const user = await requireUser("/account/profile");
  const prefix = publicPrefix(user.id);
  if (typeof url !== "string" || !url.startsWith(prefix) || url.slice(prefix.length).includes("/")) return { error: t("err.invalidPhoto") };
  const { error } = await (await createClient()).from("profiles").update({ avatar_url: url }).eq("id", user.id);
  if (error) return { error: error.message };
  await cleanFolder(user.id, url.slice(prefix.length)).catch(() => undefined);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeAvatar(): Promise<ProfileState> {
  const user = await requireUser("/account/profile");
  const { error } = await (await createClient()).from("profiles").update({ avatar_url: null }).eq("id", user.id);
  if (error) return { error: error.message };
  await cleanFolder(user.id).catch(() => undefined);
  revalidatePath("/", "layout");
  return { ok: true };
}
