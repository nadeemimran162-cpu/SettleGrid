export function CardSkeleton({ count = 3 }) {
  const safeCount = Math.max(1, Number(count) || 1);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading summary cards"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {Array.from({ length: safeCount }).map((_, i) => (
        <div
          key={`card-${i}`}
          className="sg-skeleton-card h-28 animate-pulse rounded-2xl border p-5"
        >
          <div className="sg-skeleton-bar h-3 w-24 rounded" />
          <div className="sg-skeleton-bar mt-4 h-7 w-32 rounded" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  const safeRows = Math.max(1, Number(rows) || 1);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table rows"
      className="sg-skeleton-card space-y-3 rounded-2xl border p-5"
    >
      {Array.from({ length: safeRows }).map((_, i) => (
        <div
          key={`row-${i}`}
          className="sg-skeleton-row h-11 animate-pulse rounded-xl"
        />
      ))}
    </div>
  );
}