"use client";

import { useActionState, useRef, useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { saveLocation } from "./location-actions";

export function LocationForm({ current, mapsQuery }: { current: string; mapsQuery: string }) {
  const [state, action, pending] = useActionState(saveLocation, undefined);
  const input = useRef<HTMLInputElement>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  function useMyLocation() {
    setGeoError(null);
    if (!navigator.geolocation) return setGeoError("Your browser cannot share its location. Paste the coordinates instead.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (input.current) input.current.value = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
      },
      () => setGeoError("Could not get your location. Allow location access, or paste the coordinates instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <form action={action} className="space-y-3">
      <Field label="Coordinates (latitude, longitude)" hint="Used for the map on your page and for customers searching near them. Leave empty to remove it.">
        <Input ref={input} name="coords" defaultValue={current} placeholder="28.6139, 77.2090" inputMode="decimal" />
      </Field>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
          Use my current location
        </Button>
        <a className="font-semibold text-brand-700 hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}>
          Find it on Google Maps
        </a>
      </div>
      <p className="text-xs text-neutral-500">Tip: on Google Maps, right-click your salon and click the numbers at the top of the menu to copy them, then paste here.</p>
      {geoError && <Alert>{geoError}</Alert>}
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">Saved.</Alert>}
      <Button disabled={pending}>{pending ? "Saving…" : "Save location"}</Button>
    </form>
  );
}
