import { cn } from "./ui";

/** Decorative phone frame drawn in CSS. Content is passed in; the whole thing is hidden from assistive tech. */
export function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden className={cn("relative mx-auto w-[260px] rounded-[2.6rem] bg-neutral-900 p-2.5 shadow-2xl shadow-brand-900/25 ring-1 ring-black/10 sm:w-[290px]", className)}>
      <div className="relative h-[500px] overflow-hidden rounded-[2.1rem] bg-white sm:h-[560px]">
        <div className="absolute left-1/2 top-2.5 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-neutral-900" />
        <div className="flex h-full flex-col px-4 pb-5 pt-11">{children}</div>
      </div>
    </div>
  );
}
