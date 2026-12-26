// Row types shared by web and (later) mobile. Mirror supabase/migrations.
// Full generated DB types: npx supabase gen types typescript --local

export type AppointmentStatus = "booked" | "confirmed" | "completed" | "cancelled" | "no_show";
export type AppointmentSource = "online" | "walk_in" | "phone";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "expired";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  whatsapp_opt_in?: boolean;
  gender?: "female" | "male" | "other" | null;
  preferred_locale?: "en" | "hi" | null;
}

export type PaymentMode = "none" | "deposit" | "full";
export type PaymentStatus = "none" | "pending" | "paid" | "refund_pending" | "refunded" | "failed";

export interface Business {
  /** Optional until the search filters migration is applied. */
  audience?: "everyone" | "women" | "men";
  latitude?: number | null;
  longitude?: number | null;
  /** Optional until the weekly summary migration is applied. */
  weekly_summary?: boolean;
  review_requests?: boolean;
  google_review_url?: string | null;
  monthly_revenue_goal?: number | null;
  /** Optional until the win-back migration is applied. */
  win_back_enabled?: boolean;
  win_back_days?: number;
  win_back_offer?: string | null;
  birthday_enabled?: boolean;
  birthday_offer?: string | null;
  weekly_summary_sent_for?: string | null;
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  area: string | null;
  city: string;
  pincode: string | null;
  cover_url: string | null;
  is_published: boolean;
  legal_name: string | null;
  gstin: string | null;
  gst_rate: number;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string;
  current_period_end: string | null;
  razorpay_subscription_id: string | null;
  plan: "starter" | "pro";
  billing_period: "monthly" | "yearly";
  is_founding: boolean;
  /** Whether customers pay online when booking: nothing, a deposit, or the full amount. */
  payment_mode: PaymentMode;
  deposit_percent: number;
  created_at: string;
}

export interface Staff {
  id: string;
  business_id: string;
  name: string;
  title: string | null;
  avatar_url: string | null;
  color: string;
  is_active: boolean;
  sort_order: number;
  /** Share of completed-service sales paid to this person (0 to 100). Added by the cash and staff pay migration. */
  commission_percent?: number;
}

export interface StaffHours {
  id: string;
  staff_id: string;
  business_id: string;
  weekday: number; // 0 = Sunday
  start_time: string; // "10:00:00"
  end_time: string;
}

export interface TimeOff {
  id: string;
  staff_id: string;
  business_id: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

export interface ServiceCategory {
  id: string;
  business_id: string;
  name: string;
  sort_order: number;
}

export interface Service {
  id: string;
  business_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  duration_min: number;
  price: number;
  buffer_min: number;
  is_active: boolean;
  online_booking: boolean;
}

export interface Client {
  id: string;
  business_id: string;
  profile_id: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  /** YYYY-MM-DD. Only present once the win-back migration is applied. */
  birthday?: string | null;
  tags?: string[];
  marketing_opt_out?: boolean;
  created_at: string;
}

export interface Appointment {
  id: string;
  business_id: string;
  client_id: string;
  customer_id: string | null;
  staff_id: string;
  service_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  price: number;
  notes: string | null;
  paid: boolean;
  payment_method: string | null;
  payment_status: PaymentStatus;
  amount_due_online: number;
  amount_paid_online: number;
  payment_expires_at: string | null;
  /** Rupees of the price already paid from the customer's Glamora credit (the salon collects the rest). */
  credit_applied?: number;
  /** Set when a package session paid for this booking. */
  package_purchase_id?: string | null;
  reschedule_count?: number;
  created_at: string;
}

export interface BusinessPhoto {
  id: string;
  business_id: string;
  url: string;
  sort_order: number;
}

export interface Review {
  id: string;
  business_id: string;
  appointment_id: string;
  customer_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  photos?: string[];
  owner_reply?: string | null;
  owner_replied_at?: string | null;
}

export interface SalonSearchResult {
  id: string;
  name: string;
  slug: string;
  category: string;
  area: string | null;
  city: string;
  cover_url: string | null;
  rating: number | null;
  review_count: number;
  min_price: number | null;
  /** True when this salon bought a featured listing that is live right now. */
  is_sponsored?: boolean;
}

export interface AvailableSlot {
  staff_id: string;
  slot_start: string;
}

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export const BUSINESS_CATEGORIES = [
  "Hair salon",
  "Beauty salon",
  "Barbershop",
  "Nail salon",
  "Spa & massage",
  "Makeup artist",
  "Skin clinic",
  "Bridal studio",
] as const;

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** A salon can use the dashboard and appear on the marketplace while trialing or paid. */
export function isSubscriptionUsable(b: Pick<Business, "subscription_status" | "trial_ends_at">, now = new Date()) {
  if (b.subscription_status === "active") return true;
  if (b.subscription_status === "trialing") return new Date(b.trial_ends_at) > now;
  return false;
}
