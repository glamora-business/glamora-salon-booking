export interface SetupInput {
  description?: string | null;
  cover_url?: string | null;
  phone?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_published?: boolean | null;
  serviceCount: number;
  staffCount: number;
  hoursCount: number;
  photoCount: number;
}

export interface SetupItem {
  id: "profile" | "services" | "team" | "hours" | "photos" | "location" | "published";
  label: string;
  hint: string;
  href: string;
  done: boolean;
}

export interface SetupChecklist {
  items: SetupItem[];
  done: number;
  total: number;
  complete: boolean;
}

const filled = (v: string | null | undefined) => !!v && v.trim().length > 0;

/** What a new salon still has to do before it looks good and can take bookings. */
export function buildSetupChecklist(i: SetupInput): SetupChecklist {
  const items: SetupItem[] = [
    { id: "profile", label: "Complete your profile", hint: "Description, cover photo, phone and address", href: "/business/settings", done: filled(i.description) && filled(i.cover_url) && filled(i.phone) && filled(i.address) },
    { id: "services", label: "Add your services", hint: "At least one service with a price, open for online booking", href: "/business/services", done: i.serviceCount > 0 },
    { id: "team", label: "Add a team member", hint: "Customers pick who they book with", href: "/business/team", done: i.staffCount > 0 },
    { id: "hours", label: "Set working hours", hint: "Without hours, no time slots are shown", href: "/business/team", done: i.hoursCount > 0 },
    { id: "photos", label: "Add 3 or more photos", hint: "Salons with photos get far more bookings", href: "/business/settings", done: i.photoCount >= 3 },
    { id: "location", label: "Pin your location on the map", hint: "Helps customers find you and enables Near me", href: "/business/settings", done: i.latitude != null && i.longitude != null },
    { id: "published", label: "Publish your salon", hint: "Make your page visible in search", href: "/business/settings", done: i.is_published === true },
  ];
  const done = items.filter((x) => x.done).length;
  return { items, done, total: items.length, complete: done === items.length };
}
