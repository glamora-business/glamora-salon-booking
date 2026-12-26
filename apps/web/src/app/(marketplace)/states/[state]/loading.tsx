import { PageSkeleton, Skeleton, SalonGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <Skeleton className="h-8 w-72" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-8">
        <SalonGridSkeleton count={8} />
      </div>
    </PageSkeleton>
  );
}
