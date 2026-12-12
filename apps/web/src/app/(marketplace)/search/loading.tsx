import { Container } from "@/components/ui";
import { salonGrid } from "@/components/salon-card";

export default function Loading() {
  return (
    <Container size="wide" className="py-6 sm:py-8" aria-busy="true">
      <div className="h-14 max-w-3xl animate-pulse rounded-full bg-neutral-200/70" />
      <div className="mt-8 h-7 w-56 animate-pulse rounded bg-neutral-200/70" />
      <div className={`mt-8 ${salonGrid}`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-[4/3] animate-pulse rounded-xl bg-neutral-200/70 sm:rounded-2xl" />
            <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-neutral-200/70" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-neutral-200/70" />
          </div>
        ))}
      </div>
    </Container>
  );
}
