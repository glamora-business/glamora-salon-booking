import { REWARDS_ENABLED } from "@app/core";
import { Check } from "lucide-react";
import Image from "next/image";
import { Logo } from "@/components/logo";
import { SetupNotice } from "@/components/setup-notice";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getT } from "@/i18n/server";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
      <div className="flex min-w-0 flex-col bg-neutral-50">
        <SetupNotice />
        <div className="flex items-center justify-between gap-3 p-5 sm:p-6">
          <Logo />
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher variant="header" />
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16 sm:px-6">{children}</div>
      </div>
      <div className="relative hidden lg:block">
        <Image src="/images/home/auth.webp" alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/85 via-brand-900/25 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white xl:p-14">
          <p className="max-w-md font-heading text-3xl font-bold leading-tight xl:text-4xl">{t("home.title")}</p>
          <p className="mt-3 max-w-md text-white/85">{t("home.subtitle")}</p>
          <ul className="mt-6 space-y-2.5 text-sm font-medium">
            {(["auth.benefit1", "auth.benefit2", "auth.benefit3"] as const).filter((k) => REWARDS_ENABLED || k !== "auth.benefit3").map((k) => (
              <li key={k} className="flex items-center gap-2.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20 backdrop-blur"><Check className="h-3 w-3" aria-hidden /></span>
                {t(k)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
