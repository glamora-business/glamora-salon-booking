"use server";

import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";

const publicPrefix = (businessId: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/business-media/${businessId}/gallery/`;

function refresh(slug: string) {
  revalidatePath("/business/settings");
  revalidatePath(`/s/${slug}`);
}

export async function addGalleryPhoto(url: string): Promise<{ error?: string }> {
  const { business, supabase } = await requireBusiness();
  if (typeof url !== "string" || !url.startsWith(publicPrefix(business.id))) return { error: "Invalid photo." };
  const { error } = await supabase.from("business_photos").insert({ business_id: business.id, url });
  if (error) return { error: error.message };
  refresh(business.slug);
  return {};
}

export async function deleteGalleryPhoto(id: string): Promise<{ error?: string }> {
  const { business, supabase } = await requireBusiness();
  const { data: row } = await supabase.from("business_photos").select("url").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!row) return { error: "Photo not found." };
  const { error } = await supabase.from("business_photos").delete().eq("id", id).eq("business_id", business.id);
  if (error) return { error: error.message };
  // Best effort: remove the file too. The row is already gone, so a failure here only leaves an unused file.
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/business-media/`;
  if (row.url.startsWith(prefix)) await supabase.storage.from("business-media").remove([row.url.slice(prefix.length)]);
  refresh(business.slug);
  return {};
}

/** Swaps a photo with its neighbour in the given direction. */
export async function moveGalleryPhoto(id: string, direction: "up" | "down"): Promise<{ error?: string }> {
  const { business, supabase } = await requireBusiness();
  const { data } = await supabase.from("business_photos").select("id, sort_order").eq("business_id", business.id).order("sort_order");
  const rows = data ?? [];
  const i = rows.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return {};
  const [a, b] = [rows[i], rows[j]];
  const r1 = await supabase.from("business_photos").update({ sort_order: b.sort_order }).eq("id", a.id);
  const r2 = await supabase.from("business_photos").update({ sort_order: a.sort_order }).eq("id", b.id);
  if (r1.error || r2.error) return { error: "Could not reorder photos." };
  refresh(business.slug);
  return {};
}
