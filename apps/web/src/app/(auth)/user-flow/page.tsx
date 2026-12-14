import { ArrowLeft, ChevronRight, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";

export const metadata = { title: "Sign up or log in" };

/** Fresha-style chooser shown before the log-in form. */
export default async function UserFlowPage() {
  const t = await getT();
  const options = [
    { href: "/login", title: t("uf.customers", { name: site.name }), text: t("uf.customersText") },
    { href: "/login?next=/business/calendar", title: t("uf.pros", { name: site.name }), text: t("uf.prosText") },
  ];
  return (
    <div className="flex w-full max-w-md flex-col self-stretch">
      <Link href="/" className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-neutral-100" aria-label={t("uf.back")}>
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="mt-4 text-center text-2xl font-bold tracking-tight sm:text-[1.75rem]">{t("uf.title")}</h1>
      <div className="mt-8 space-y-3">
        {options.map((o) => (
          <Link
            key={o.href}
            href={o.href}
            className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white px-5 py-4 transition-colors hover:border-neutral-400 sm:py-5"
          >
            <span>
              <span className="block font-semibold">{o.title}</span>
              <span className="mt-0.5 block text-sm text-neutral-500">{o.text}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-neutral-400" />
          </Link>
        ))}
      </div>
      <div className="mt-auto flex justify-center pt-16">
        <Link href="/legal/contact" className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50">
          <LifeBuoy className="h-4 w-4" /> {t("uf.help")}
        </Link>
      </div>
    </div>
  );
}
