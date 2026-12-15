import { PageSkeleton, Skeleton, SalonGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <Skeleton className="h-56 w-full rounded-3xl sm:h-72" />
      <Skeleton className="mt-8 h-7 w-56" />
      <div className="mt-6">
        <SalonGridSkeleton count={8} />
      </div>
    </PageSkeleton>
  );
}
