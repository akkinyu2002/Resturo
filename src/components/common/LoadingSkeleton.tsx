export function MenuGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading menu">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-[#E4DFD5] bg-white"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-[#EFECE5]" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#EFECE5]" />
            <div className="h-3 w-full animate-pulse rounded bg-[#EFECE5]" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-[#EFECE5]" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-4 w-20 animate-pulse rounded bg-[#EFECE5]" />
              <div className="h-8 w-20 animate-pulse rounded-lg bg-[#EFECE5]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 w-full animate-pulse rounded-xl border border-[#E4DFD5] bg-white" />
      ))}
    </div>
  );
}
