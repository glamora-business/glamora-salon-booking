import { salonGrid } from "@/components/salon-card";
import { Container } from "@/components/ui";

/** Grey placeholder block with a soft shimmer, still for people who have asked for reduced motion. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton-shimmer rounded-lg bg-neutral-200/70 ${className}`} />;
}

export function SalonGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={salonGrid} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[4/3] rounded-xl sm:rounded-2xl" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/** Stack of card-shaped rows, used for bookings, waitlists and similar lists. */
export function CardListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row">
          <Skeleton className="aspect-[2/1] w-full shrink-0 rounded-xl sm:aspect-auto sm:h-24 sm:w-32" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <Container size="wide" className="py-6 sm:py-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {children}
    </Container>
  );
}
