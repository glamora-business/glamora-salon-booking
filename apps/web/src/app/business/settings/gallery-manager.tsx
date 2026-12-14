"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Alert, Button } from "@/components/ui";
import { IMAGE_TYPES, resizeImage } from "@/lib/image-resize";
import { createClient } from "@/lib/supabase/client";
import { addGalleryPhoto, deleteGalleryPhoto, moveGalleryPhoto } from "../gallery-actions";

const MAX = 12;

type Photo = { id: string; url: string };

export function GalleryManager({ businessId, photos }: { businessId: string; photos: Photo[] }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  // Server data refreshes after every action (revalidatePath), so `photos` is always current.
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res.error) setError(res.error);
    });

  function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, MAX - photos.length);
    run(async () => {
      const supabase = createClient();
      for (const file of list) {
        if (!IMAGE_TYPES.includes(file.type)) return { error: "Please choose JPG, PNG or WebP images." };
        const blob = await resizeImage(file);
        const path = `${businessId}/gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
        const up = await supabase.storage.from("business-media").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (up.error) return { error: up.error.message };
        const res = await addGalleryPhoto(supabase.storage.from("business-media").getPublicUrl(path).data.publicUrl);
        if (res.error) return res;
      }
      return {};
    });
  }

  return (
    <div className="space-y-4">
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Gallery photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
              <div className="flex items-center justify-between gap-1 p-1.5">
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="sm" disabled={busy || i === 0} onClick={() => run(() => moveGalleryPhoto(p.id, "up"))} aria-label="Move earlier">
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={busy || i === photos.length - 1} onClick={() => run(() => moveGalleryPhoto(p.id, "down"))} aria-label="Move later">
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => confirm("Delete this photo?") && run(() => deleteGalleryPhoto(p.id))}
                  aria-label="Delete photo"
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex h-10 cursor-pointer items-center rounded-full bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800 has-[:disabled]:opacity-50">
          {busy ? "Working…" : "Add photos"}
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy || photos.length >= MAX} onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
        </label>
        <span className="text-sm text-neutral-500">
          {photos.length} of {MAX} photos
        </span>
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
