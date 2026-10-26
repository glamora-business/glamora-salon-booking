import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-neutral-500">{site.description}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">For customers</p>
          <ul className="space-y-2 text-sm text-neutral-600">
            <li><Link href="/search">Find a salon</Link></li>
            <li><Link href="/account">My bookings</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">For business</p>
          <ul className="space-y-2 text-sm text-neutral-600">
            <li><Link href="/for-business">Why {site.name}</Link></li>
            <li><Link href="/for-business#pricing">Pricing</Link></li>
            <li><Link href="/signup?next=/business/onboarding">List your salon</Link></li>
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-neutral-200 py-6 text-center text-xs text-neutral-500">
        <span>© {new Date().getFullYear()} {site.name}. Made in India</span>
        <Link href="/legal/terms">Terms</Link>
        <Link href="/legal/privacy">Privacy</Link>
        <Link href="/legal/refunds">Refunds</Link>
        <Link href="/legal/contact">Contact</Link>
      </div>
    </footer>
  );
}
