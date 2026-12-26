// Typed data access shared by the web app and the future Expo mobile app.
// Every function takes a Supabase client so it works in server components, route handlers and React Native.
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Appointment,
  BusinessPhoto,
  AvailableSlot,
  Business,
  RatingStats,
  Review,
  SalonSearchResult,
  Service,
  ServiceCategory,
  Staff,
  StaffHours,
} from "@app/core";
import { ratingStats } from "@app/core";

export type Db = SupabaseClient;

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------------------------------------------------------------- marketplace

export async function searchSalons(db: Db, params: { query?: string; city?: string; limit?: number } = {}) {
  const res = await db.rpc("search_businesses", {
    p_query: params.query || null,
    p_city: params.city || null,
    p_limit: params.limit ?? 24,
  });
  return check<SalonSearchResult[]>(res) ?? [];
}

export interface SalonDetail {
  business: Business;
  categories: ServiceCategory[];
  services: Service[];
  staff: Staff[];
  staffServices: { staff_id: string; service_id: string }[];
  hours: StaffHours[];
  reviews: (Review & { author: string | null })[];
  photos: BusinessPhoto[];
  rating: number | null;
  /** Computed from every review, not just the latest ones returned in `reviews`. */
  reviewStats: RatingStats;
}

export async function getSalonBySlug(db: Db, slug: string): Promise<SalonDetail | null> {
  const { data: business } = await db.from("businesses").select("*").eq("slug", slug).maybeSingle<Business>();
  if (!business) return null;
  const id = business.id;
  const [categories, services, staff, staffServices, hours, reviews, photos, allRatings] = await Promise.all([
    db.from("service_categories").select("*").eq("business_id", id).order("sort_order"),
    db.from("services").select("*").eq("business_id", id).eq("is_active", true).order("created_at"),
    db.from("staff").select("*").eq("business_id", id).eq("is_active", true).order("sort_order"),
    db.from("staff_services").select("staff_id, service_id").eq("business_id", id),
    db.from("staff_hours").select("*").eq("business_id", id),
    db.from("reviews").select("*").eq("business_id", id).eq("is_hidden", false).order("created_at", { ascending: false }).limit(20),
    // Tolerate the gallery table not existing yet (migration not applied): treat as no photos.
    db.from("business_photos").select("*").eq("business_id", id).order("sort_order"),
    db.from("reviews").select("rating").eq("business_id", id).eq("is_hidden", false).limit(5000),
  ]);
  const reviewRows = check<Review[]>(reviews) ?? [];
  // The rating and the star breakdown use every review; `reviews` only carries the latest 20 to display.
  const reviewStats = allRatings.error
    ? ratingStats(reviewRows.map((r) => r.rating))
    : ratingStats(((allRatings.data as { rating: number }[] | null) ?? []).map((r) => r.rating));
  const rating = reviewStats.average;
  return {
    business,
    categories: check<ServiceCategory[]>(categories) ?? [],
    services: check<Service[]>(services) ?? [],
    staff: check<Staff[]>(staff) ?? [],
    staffServices: check<{ staff_id: string; service_id: string }[]>(staffServices) ?? [],
    hours: check<StaffHours[]>(hours) ?? [],
    // Reviewer names are private; show a friendly label instead.
    reviews: reviewRows.map((r) => ({ ...r, author: null })),
    photos: photos.error ? [] : ((photos.data as BusinessPhoto[] | null) ?? []),
    rating,
    reviewStats,
  };
}

export async function getAvailableSlots(
  db: Db,
  params: { businessId: string; serviceId: string; date: string; staffId?: string | null },
) {
  const res = await db.rpc("get_available_slots", {
    p_business_id: params.businessId,
    p_service_id: params.serviceId,
    p_date: params.date,
    p_staff_id: params.staffId || null,
  });
  return check<AvailableSlot[]>(res) ?? [];
}

/** Start times when one professional can do all the services in a row. */
export async function getAvailableSlotsMulti(
  db: Db,
  params: { businessId: string; serviceIds: string[]; date: string; staffId?: string | null },
) {
  const res = await db.rpc("get_available_slots_multi", {
    p_business_id: params.businessId,
    p_service_ids: params.serviceIds,
    p_date: params.date,
    p_staff_id: params.staffId || null,
  });
  return check<AvailableSlot[]>(res) ?? [];
}

/** Books several services back to back. Returns the id of the first appointment. */
export async function bookAppointments(
  db: Db,
  params: { businessId: string; serviceIds: string[]; startsAt: string; staffId?: string | null; notes?: string },
) {
  const res = await db.rpc("book_appointments", {
    p_business_id: params.businessId,
    p_service_ids: params.serviceIds,
    p_starts_at: params.startsAt,
    p_staff_id: params.staffId || null,
    p_notes: params.notes || null,
  });
  return check<string>(res);
}

export async function bookAppointment(
  db: Db,
  params: { businessId: string; serviceId: string; startsAt: string; staffId?: string | null; notes?: string; couponCode?: string | null },
) {
  const res = await db.rpc("book_appointment", {
    p_business_id: params.businessId,
    p_service_id: params.serviceId,
    p_starts_at: params.startsAt,
    p_staff_id: params.staffId || null,
    p_notes: params.notes || null,
    p_coupon_code: params.couponCode || null,
  });
  return check<string>(res);
}

export interface CouponQuote {
  coupon_id: string | null;
  discount: number;
  message: string | null;
}

/** Previews a promo code for one service. With no code, returns the best auto-applied offer (if any). */
export async function quoteCoupon(db: Db, params: { businessId: string; serviceId: string; code?: string | null }) {
  const res = await db.rpc("quote_coupon", { p_business_id: params.businessId, p_service_id: params.serviceId, p_code: params.code || null });
  const row = check<CouponQuote[]>(res)?.[0];
  return row ? { ...row, discount: Number(row.discount) } : { coupon_id: null, discount: 0, message: null };
}

// ---------------------------------------------------------------- customer

export type CustomerAppointment = Appointment & {
  business: Pick<Business, "name" | "slug" | "area" | "city" | "cover_url" | "phone"> | null;
  service: Pick<Service, "name" | "duration_min"> | null;
  staff: Pick<Staff, "name"> | null;
  review: { id: string; rating: number } | null;
};

export async function getMyAppointments(db: Db, userId: string) {
  const res = await db
    .from("appointments")
    .select(
      "*, business:businesses(name, slug, area, city, cover_url, phone), service:services(name, duration_min), staff:staff(name), review:reviews(id, rating)",
    )
    .eq("customer_id", userId)
    .order("starts_at", { ascending: false });
  return check<CustomerAppointment[]>(res) ?? [];
}

export async function cancelMyAppointment(db: Db, appointmentId: string) {
  check(await db.rpc("cancel_my_appointment", { p_appointment_id: appointmentId }));
}

/** Moves the customer's own upcoming booking to another available slot (enforced in the database). */
export async function rescheduleMyAppointment(db: Db, appointmentId: string, newStartsAt: string) {
  check(await db.rpc("reschedule_my_appointment", { p_appointment_id: appointmentId, p_new_starts_at: newStartsAt }));
}

export async function addReview(
  db: Db,
  params: { businessId: string; appointmentId: string; customerId: string; rating: number; comment?: string; photos?: string[] },
) {
  check(
    await db.from("reviews").insert({
      business_id: params.businessId,
      appointment_id: params.appointmentId,
      customer_id: params.customerId,
      rating: params.rating,
      comment: params.comment || null,
      photos: params.photos ?? [],
    }),
  );
}

// ---------------------------------------------------------------- business

export async function getMyBusiness(db: Db, userId: string) {
  const { data } = await db.from("businesses").select("*").eq("owner_id", userId).maybeSingle<Business>();
  return data;
}

export type CalendarAppointment = Appointment & {
  client: { id: string; full_name: string; phone: string | null } | null;
  service: { name: string; duration_min: number } | null;
};

export async function getAppointmentsBetween(db: Db, businessId: string, from: string, to: string) {
  const res = await db
    .from("appointments")
    .select("*, client:clients(id, full_name, phone), service:services(name, duration_min)")
    .eq("business_id", businessId)
    .gte("starts_at", from)
    .lt("starts_at", to)
    .order("starts_at");
  return check<CalendarAppointment[]>(res) ?? [];
}
