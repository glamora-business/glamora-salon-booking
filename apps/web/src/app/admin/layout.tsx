import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getPlatformRole, requireUser } from "@/lib/auth";
import { AdminMobileBar, AdminNav } from "./nav";

export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
// Always fresh and never cached: this is private, live data.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/admin");
  const role = await getPlatformRole();
  if (!role) redirect("/");

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 lg:flex-row">
      <aside className="hidden overflow-y-auto border-r border-neutral-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen lg:w-60 lg:shrink-0 xl:w-64">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <Logo href="/admin" />
            <ThemeToggle />
          </div>
          <p className="mt-3 rounded-lg bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-600 ring-1 ring-neutral-200">
            Glamora admin · {role === "super_admin" ? "Super admin" : "Support"}
          </p>
        </div>
        <AdminNav role={role} />
      </aside>
      <div className="min-w-0 flex-1">
        <AdminMobileBar role={role} />
        <main className="p-4 sm:p-6 lg:p-8 xl:p-10">{children}</main>
      </div>
    </div>
  );
}
