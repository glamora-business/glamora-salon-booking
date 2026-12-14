import "server-only";
import { getUser } from "./auth";
import { createClient, isSupabaseConfigured } from "./supabase/server";

export type FavouriteState = { signedIn: boolean; ids: Set<string> };

/** The signed-in user's saved salon ids. Returns an empty set when signed out or the table is unavailable. */
export async function getFavouriteState(): Promise<FavouriteState> {
  if (!isSupabaseConfigured()) return { signedIn: false, ids: new Set() };
  const user = await getUser();
  if (!user) return { signedIn: false, ids: new Set() };
  const { data, error } = await (await createClient()).from("favourites").select("business_id").eq("user_id", user.id);
  return { signedIn: true, ids: new Set(error ? [] : (data ?? []).map((r) => r.business_id as string)) };
}
