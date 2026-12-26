import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { getT, getLocale } from "@/i18n/server";
import { getProfile, requireUser } from "@/lib/auth";
import { isWhatsAppConfigured } from "@/lib/whatsapp";
import { AvatarEditor, ProfileDetailsForm } from "./profile-client";

export const metadata = { title: "Profile & settings" };

export default async function ProfilePage() {
  const user = await requireUser("/account/profile");
  const [profile, t, cookieLocale] = await Promise.all([getProfile(), getT(), getLocale()]);
  const locale = profile?.preferred_locale ?? cookieLocale;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div>
        <Link href="/account" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t("nav.myBookings")}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t("profile.title")}</h1>
      </div>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">{t("profile.photo")}</h2>
        <AvatarEditor userId={user.id} name={profile?.full_name ?? ""} gender={profile?.gender} url={profile?.avatar_url ?? null} />
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">{t("profile.details")}</h2>
        <ProfileDetailsForm
          fullName={profile?.full_name ?? ""}
          phone={profile?.phone ?? ""}
          gender={profile?.gender}
          locale={locale}
          whatsappOptIn={Boolean(profile?.whatsapp_opt_in)}
          whatsappAvailable={isWhatsAppConfigured()}
        />
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">{t("profile.account")}</h2>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-neutral-500">{t("profile.email")}</dt>
            <dd className="break-all font-medium">{profile?.email ?? user.email}</dd>
          </div>
          <div>
            <dt className="text-neutral-500">{t("profile.password")}</dt>
            <dd>
              <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">
                {t("profile.changePassword")}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-neutral-500">{t("profile.myData")}</dt>
            <dd>
              <a href="/account/export" download className="font-medium text-brand-700 hover:underline">
                {t("profile.downloadData")}
              </a>
              <p className="mt-0.5 text-xs text-neutral-500">{t("profile.downloadDataHint")}</p>
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
