import { CardListSkeleton, PageSkeleton, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mb-4 mt-8 h-5 w-28" />
          <CardListSkeleton rows={3} />
        </div>
        <Skeleton className="hidden h-56 rounded-2xl lg:block" />
      </div>
    </PageSkeleton>
  );
}
