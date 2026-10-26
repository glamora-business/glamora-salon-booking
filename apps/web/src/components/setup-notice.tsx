import { isSupabaseConfigured } from "@/lib/supabase/server";

/** Shown until Supabase keys are added to .env.local. */
export function SetupNotice() {
  if (isSupabaseConfigured()) return null;
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      Database not connected yet — copy <code>apps/web/.env.example</code> to <code>.env.local</code> and add your Supabase keys
      (see SETUP.md).
    </div>
  );
}
