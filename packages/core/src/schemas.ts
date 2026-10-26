import { z } from "zod";

const optional = (s: z.ZodString) => s.optional().or(z.literal(""));

const phone = optional(z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone number"));

export const businessSchema = z.object({
  name: z.string().trim().min(2, "Business name is required").max(80),
  category: z.string().trim().min(2),
  phone,
  email: optional(z.string().trim().email()),
  address: optional(z.string().trim().max(200)),
  area: optional(z.string().trim().max(80)),
  city: z.string().trim().min(2, "City is required").max(60),
  pincode: optional(z.string().trim().regex(/^\d{6}$/, "6-digit pincode")),
  description: optional(z.string().trim().max(1000)),
});
export type BusinessInput = z.infer<typeof businessSchema>;

export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: optional(z.string().trim().max(500)),
  category_id: optional(z.string().uuid()),
  duration_min: z.coerce.number().int().min(5).max(600),
  price: z.coerce.number().min(0).max(1_000_000),
  buffer_min: z.coerce.number().int().min(0).max(120).default(0),
  online_booking: z.boolean().default(true),
});
export type ServiceInput = z.infer<typeof serviceSchema>;

export const staffSchema = z.object({
  name: z.string().trim().min(2).max(60),
  title: optional(z.string().trim().max(60)),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#7c3aed"),
});
export type StaffInput = z.infer<typeof staffSchema>;

export const clientSchema = z.object({
  full_name: z.string().trim().min(2, "Name is required").max(80),
  phone,
  email: optional(z.string().trim().email()),
  notes: optional(z.string().trim().max(2000)),
});
export type ClientInput = z.infer<typeof clientSchema>;

export const reviewSchema = z.object({
  appointment_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: optional(z.string().trim().max(1000)),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Convert "" from forms to null for the database. */
export function emptyToNull<T extends Record<string, unknown>>(obj: T): { [K in keyof T]: T[K] | null } {
  const out = {} as { [K in keyof T]: T[K] | null };
  for (const k in obj) out[k] = obj[k] === "" ? null : obj[k];
  return out;
}
