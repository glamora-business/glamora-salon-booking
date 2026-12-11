export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 sm:pt-6 lg:px-8" aria-busy="true">
      <div className="mt-6 h-9 w-2/3 animate-pulse rounded bg-neutral-100" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-neutral-100" />
      <div className="mt-6 aspect-[2/1] animate-pulse rounded-3xl bg-neutral-100" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-2xl bg-neutral-100" />
        ))}
      </div>
    </div>
  );
}
