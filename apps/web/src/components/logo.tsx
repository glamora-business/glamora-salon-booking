import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "./ui";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 text-xl font-extrabold tracking-tight", className)}>
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-pink-500 text-sm text-white">
        {site.name[0]}
      </span>
      {site.name.toLowerCase()}
    </Link>
  );
}
