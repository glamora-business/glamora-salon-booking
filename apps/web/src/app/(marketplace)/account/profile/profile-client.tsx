"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Avatar, type AvatarGender } from "@/components/avatar";
import { Alert, Button, Field, Input, Select, cn } from "@/components/ui";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { removeAvatar, saveAvatar, saveProfile } from "./actions";

const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/** Centre-crops to a square and downsizes to 320px, which also drops EXIF data such as GPS. */
async function toSquareBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 320, 320);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.85));
  if (!blob) throw new Error("encode");
  return blob;
}

export function AvatarEditor({ userId, name, gender, url }: { userId: string; name: string; gender: AvatarGender; url: string | null }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(url);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "green" | "red"; text: string } | null>(null);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED.includes(file.type) || file.size > MAX_INPUT_BYTES) {
      setMsg({ tone: "red", text: t("profile.photoType") });
      return;
    }
    setMsg(null);
    start(async () => {
      try {
        const blob = await toSquareBlob(file);
        const path = `${userId}/${Date.now()}.webp`;
        const supabase = createClient();
        const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (up.error) throw up.error;
        const publicUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
        const res = await saveAvatar(publicUrl);
        if (res?.error) throw new Error(res.error);
        setCurrent(publicUrl);
        setMsg({ tone: "green", text: t("profile.photoSaved") });
      } catch {
        setMsg({ tone: "red", text: t("profile.photoError") });
      }
    });
  }

  function onRemove() {
    setMsg(null);
    start(async () => {
      const res = await removeAvatar();
      if (res?.error) setMsg({ tone: "red", text: t("profile.photoError") });
      else {
        setCurrent(null);
        setMsg({ tone: "green", text: t("profile.photoRemoved") });
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-5">
        <Avatar url={current} name={name} gender={gender} size={96} className="ring-4 ring-brand-100" />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onPick} aria-label={t("profile.upload")} />
            <Button type="button" size="sm" disabled={pending} onClick={() => input.current?.click()}>
              {pending ? t("profile.uploading") : current ? t("profile.change") : t("profile.upload")}
            </Button>
            {current && (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={onRemove}>
                {t("profile.remove")}
              </Button>
            )}
          </div>
          <p className="text-xs text-neutral-500">{t("profile.photoHint")}</p>
          {!current && <p className="text-xs text-neutral-500">{t("profile.defaultAvatar")}</p>}
        </div>
      </div>
      <div aria-live="polite" className="mt-3">
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      </div>
    </div>
  );
}

const GENDERS = ["female", "male", "other"] as const;

export function ProfileDetailsForm(props: {
  fullName: string;
  phone: string;
  gender: AvatarGender;
  locale: Locale;
  whatsappOptIn: boolean;
  whatsappAvailable: boolean;
}) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const [gender, setGender] = useState<AvatarGender>(props.gender ?? null);
  return (
    <form action={action} className="space-y-5">
      <Field label={t("profile.name")}>
        <Input name="full_name" defaultValue={props.fullName} required minLength={2} maxLength={80} autoComplete="name" />
      </Field>
      <Field label={t("profile.mobile")}>
        <Input name="phone" defaultValue={props.phone} type="tel" autoComplete="tel" />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-neutral-800">{t("profile.gender")}</legend>
        <input type="hidden" name="gender" value={gender ?? ""} />
        <div className="flex flex-wrap gap-4">
          {GENDERS.map((g) => (
            <button
              type="button"
              key={g}
              aria-pressed={gender === g}
              onClick={() => setGender(g)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-sm font-medium transition",
                gender === g ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-neutral-300",
              )}
            >
              <Avatar gender={g} name={t(`profile.gender.${g}`)} size={56} />
              {t(`profile.gender.${g}`)}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-neutral-500">{t("profile.genderHint")}</p>
      </fieldset>

      <Field label={t("profile.language")} hint={t("profile.languageHint")}>
        <Select name="preferred_locale" defaultValue={props.locale}>
          {LOCALES.map((l) => (
            <option key={l} value={l} lang={l}>
              {LOCALE_NAMES[l]}
            </option>
          ))}
        </Select>
      </Field>

      {props.whatsappAvailable && (
        <label className="flex items-start gap-2 text-sm text-neutral-600">
          <input type="checkbox" name="whatsapp_opt_in" defaultChecked={props.whatsappOptIn} className="mt-0.5 h-4 w-4" />
          <span>{t("profile.whatsapp")}</span>
        </label>
      )}

      <div aria-live="polite">
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.ok && <Alert tone="green">{t("profile.saved")}</Alert>}
      </div>
      <Button disabled={pending}>{pending ? t("profile.saving") : t("profile.save")}</Button>
    </form>
  );
}
