"use client";

import { useState, useTransition } from "react";
import { SalonCover } from "@/components/salon-card";
import { Alert, Button } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { setCoverUrl } from "../actions";

const MAX_MB = 5;

export function CoverUpload({ businessId, current }: { businessId: string; current: string | null }) {
  const [url, setUrl] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function onFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Please choose an image.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Image must be under ${MAX_MB} MB.`);
    const supabase = createClient();
    const path = `${businessId}/cover-${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("business-media").upload(path, file, { upsert: true, contentType: file.type });
    if (error) return setError(error.message);
    const publicUrl = supabase.storage.from("business-media").getPublicUrl(path).data.publicUrl;
    setUrl(publicUrl);
    start(() => setCoverUrl(publicUrl));
  }

  return (
    <div className="space-y-3">
      <div className="aspect-[2/1] overflow-hidden rounded-xl bg-neutral-100 lg:aspect-[21/9]">
        <SalonCover name="Cover" url={url} />
      </div>
      <div className="flex gap-2">
        <label className="inline-flex h-10 cursor-pointer items-center rounded-full bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800">
          {pending ? "Saving…" : "Upload photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
        {url && (
          <Button
            variant="ghost"
            onClick={() => {
              setUrl(null);
              start(() => setCoverUrl(null));
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
