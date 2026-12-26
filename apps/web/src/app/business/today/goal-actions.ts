"use server";

import { parseGoalInput } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

export async function saveRevenueGoal(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("owner");
  const goal = parseGoalInput(String(form.get("goal") ?? ""));
  if (goal === null) return { error: "Enter an amount in rupees, for example 150000." };
  const { error } = await supabase.from("businesses").update({ monthly_revenue_goal: goal || null }).eq("id", business.id);
  if (error) return { error: "Could not save. If this keeps happening, contact support." };
  revalidatePath("/business/today");
  return { ok: true };
}
