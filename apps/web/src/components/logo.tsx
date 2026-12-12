import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "./ui";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight text-neutral-950", className)}>
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-600 text-sm text-white shadow-sm shadow-brand-600/30">
        {site.name[0]}
      </span>
      {site.name.toLowerCase()}
    </Link>
  );
}
