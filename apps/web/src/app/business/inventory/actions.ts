"use server";

import { hasAccess, isStockReason, stockChange } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/,/g, "").trim());

export async function addItem(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage", "inventory");
  const name = String(form.get("name") ?? "").trim();
  const unit = String(form.get("unit") ?? "pcs").trim() || "pcs";
  const lowAt = form.get("low_stock_at") === "" ? 0 : num(form.get("low_stock_at"));
  const opening = form.get("quantity") === "" ? 0 : num(form.get("quantity"));
  if (name.length < 2 || name.length > 80) return { error: "Enter the product name." };
  if (unit.length > 12) return { error: "Unit is too long (for example pcs, ml, kg)." };
  if (![lowAt, opening].every((n) => Number.isFinite(n) && n >= 0 && n < 10_000_000)) return { error: "Quantities must be 0 or more." };

  const { data, error } = await supabase.from("inventory_items").insert({ business_id: business.id, name, unit, low_stock_at: lowAt }).select("id").single();
  if (error) return { error: error.code === "23505" ? "You already have a product with this name." : "Could not add the product. Please try again." };
  if (opening > 0) {
    const res = await supabase.rpc("adjust_stock", { p_item: data.id, p_change: opening, p_reason: "purchase", p_note: "Opening stock" });
    if (res.error) return { error: "The product was added, but the opening stock could not be saved." };
  }
  revalidatePath("/business/inventory");
  return { ok: true };
}

export async function changeStock(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase, role } = await requireBusiness("operate", "inventory");
  const id = String(form.get("item_id") ?? "");
  const reason = String(form.get("reason") ?? "");
  const amount = num(form.get("amount"));
  const note = String(form.get("note") ?? "").trim().slice(0, 200) || null;
  if (!isStockReason(reason)) return { error: "Choose what happened." };
  if (reason === "adjustment" && !hasAccess(role, "manage")) return { error: "Only the owner or a manager can correct a count." };
  if (!Number.isFinite(amount) || amount < 0 || amount >= 10_000_000 || (reason !== "adjustment" && amount === 0)) return { error: "Enter an amount greater than 0." };

  const { data: item } = await supabase.from("inventory_items").select("quantity").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!item) return { error: "Product not found." };
  const change = stockChange(reason, amount, Number(item.quantity));
  if (change === 0) return { error: "That is the same as the current stock." };

  const { error } = await supabase.rpc("adjust_stock", { p_item: id, p_change: change, p_reason: reason, p_note: note });
  if (error) return { error: error.message.startsWith("Not enough stock") ? error.message : "Could not update the stock. Please try again." };
  revalidatePath("/business/inventory");
  return { ok: true, id };
}

export async function setItemActive(id: string, active: boolean) {
  const { business, supabase } = await requireBusiness("manage", "inventory");
  await supabase.from("inventory_items").update({ is_active: active }).eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/inventory");
}
