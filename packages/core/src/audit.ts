/** Turns raw audit log rows into short, readable lines for the owner's Activity page. */
export type AuditAction = "insert" | "update" | "delete";
export type AuditEntry = { action: AuditAction; table_name: string; changes: Record<string, unknown> | null };

const TABLE_LABEL: Record<string, string> = {
  appointments: "Appointment",
  services: "Service",
  staff: "Team member",
  clients: "Client",
  coupons: "Offer",
  business_members: "Team access",
  inventory_items: "Product",
  expenses: "Expense",
  cash_closes: "Cash close",
};
const VERB: Record<AuditAction, string> = { insert: "added", update: "changed", delete: "deleted" };

const FIELD_LABEL: Record<string, string> = {
  status: "Status",
  starts_at: "Start",
  ends_at: "End",
  price: "Price",
  paid: "Paid",
  payment_method: "Payment method",
  staff_id: "Team member",
  service_id: "Service",
  notes: "Notes",
  name: "Name",
  full_name: "Name",
  phone: "Phone",
  email: "Email",
  duration_min: "Duration (min)",
  is_active: "Active",
  online_booking: "Online booking",
  role: "Role",
  code: "Code",
  value: "Value",
  quantity: "Stock",
  amount: "Amount",
  category: "Category",
  counted_cash: "Counted cash",
  commission_percent: "Commission %",
  low_stock_at: "Low stock at",
};
// Technical columns that would only add noise.
const HIDDEN = new Set(["id", "business_id", "created_at", "blocked_until", "reminder_sent_at", "razorpay_order_id", "razorpay_payment_id", "razorpay_refund_id", "payment_expires_at", "amount_due_online", "amount_paid_online", "payment_status", "customer_id", "client_id", "user_id", "profile_id", "sort_order", "color", "avatar_url"]);

export function tableLabel(table: string): string {
  return TABLE_LABEL[table] ?? table;
}

export function auditTitle(e: AuditEntry): string {
  const c = e.changes ?? {};
  const named = e.action === "update" ? null : (c.name ?? c.full_name ?? c.code ?? c.invited_email);
  return `${tableLabel(e.table_name)}${typeof named === "string" && named ? ` "${named}"` : ""} ${VERB[e.action]}`;
}

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "empty";
  if (typeof v === "boolean") return v ? "yes" : "no";
  const s = String(v);
  return s.length > 40 ? `${s.slice(0, 37)}...` : s;
}

/** "Price: 500 to 600" lines for an update. Inserts and deletes have no detail lines. */
export function auditDetails(e: AuditEntry): string[] {
  if (e.action !== "update" || !e.changes) return [];
  const out: string[] = [];
  for (const [key, val] of Object.entries(e.changes)) {
    if (HIDDEN.has(key)) continue;
    const { from, to } = (val ?? {}) as { from?: unknown; to?: unknown };
    out.push(`${FIELD_LABEL[key] ?? key.replace(/_/g, " ")}: ${show(from)} to ${show(to)}`);
  }
  return out.slice(0, 6);
}
