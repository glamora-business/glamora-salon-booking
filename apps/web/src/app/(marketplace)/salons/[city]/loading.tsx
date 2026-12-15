import { PageSkeleton, Skeleton, SalonGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-9 w-2/3 max-w-xl" />
      <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      <div className="mt-8">
        <SalonGridSkeleton count={8} />
      </div>
    </PageSkeleton>
  );
}
