import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 sm:py-12 md:grid-cols-4 lg:px-8">
        <div className="col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-neutral-500">{site.description}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">For customers</p>
          <ul className="space-y-1 text-sm text-neutral-600">
            <li><Link className="inline-block py-1.5 hover:text-neutral-950" href="/search">Find a salon</Link></li>
            <li><Link className="inline-block py-1.5 hover:text-neutral-950" href="/account">My bookings</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold">For business</p>
          <ul className="space-y-1 text-sm text-neutral-600">
            <li><Link className="inline-block py-1.5 hover:text-neutral-950" href="/for-business">Why {site.name}</Link></li>
            <li><Link className="inline-block py-1.5 hover:text-neutral-950" href="/for-business#pricing">Pricing</Link></li>
            <li><Link className="inline-block py-1.5 hover:text-neutral-950" href="/signup?next=/business/onboarding">List your salon</Link></li>
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-neutral-200 px-4 py-6 text-center text-xs text-neutral-500">
        <span className="w-full sm:w-auto">© {new Date().getFullYear()} {site.name}. Made in India</span>
        <Link className="py-1 hover:text-neutral-900" href="/legal/terms">Terms</Link>
        <Link className="py-1 hover:text-neutral-900" href="/legal/privacy">Privacy</Link>
        <Link className="py-1 hover:text-neutral-900" href="/legal/refunds">Refunds</Link>
        <Link className="py-1 hover:text-neutral-900" href="/legal/contact">Contact</Link>
      </div>
    </footer>
  );
}
