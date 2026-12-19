import { createServiceClient } from "./supabase/server";

/** Records one admin action. Call after the change succeeds; never throws, so a log failure cannot undo the action. */
export async function logAdminAction(adminId: string, action: string, targetTable: string, targetId: string | null, details?: Record<string, unknown>) {
  try {
    await createServiceClient().from("admin_audit_log").insert({ admin_id: adminId, action, target_table: targetTable, target_id: targetId, details: details ?? null });
  } catch (e) {
    console.error("admin audit log failed", e);
  }
}
