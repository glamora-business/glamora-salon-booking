/** Great-circle distance in kilometres between two points (haversine formula). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Parses "28.6139, 77.2090" (as copied from Google Maps) or "28.6139 77.2090". Returns null if invalid. */
export function parseCoordinates(input: string | null | undefined): { lat: number; lng: number } | null {
  if (!input) return null;
  const m = input.trim().match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** "Under 1 km", "2.4 km", "12 km". */
export function formatDistance(km: number): string {
  if (km < 1) return "Under 1 km";
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}
