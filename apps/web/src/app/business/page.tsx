import { hasAccess } from "@app/core";
import { redirect } from "next/navigation";
import { getBusinessAccessClaiming } from "@/lib/auth";

/** Owners, managers and receptionists land on Today; stylists go straight to their calendar. */
export default async function BusinessHome() {
  const access = await getBusinessAccessClaiming();
  redirect(access && hasAccess(access.role, "operate") ? "/business/today" : "/business/calendar");
}
