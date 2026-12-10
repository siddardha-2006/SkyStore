export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sky-card p-4 animate-pulse space-y-3">
          <div className="aspect-square rounded-lg bg-sky-surface" />
          <div className="h-3 w-1/3 rounded bg-sky-surface" />
          <div className="h-4 w-5/6 rounded bg-sky-surface" />
          <div className="h-4 w-1/2 rounded bg-sky-surface" />
          <div className="h-9 w-full rounded-lg bg-sky-surface" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="sky-card p-4 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 rounded-lg bg-sky-surface" />
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading SKY STORE...' }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center gap-3">
      <div className="h-10 w-10 rounded-full border-2 border-sky-border border-t-sky-aqua animate-spin" />
      <p className="text-sm text-sky-muted">{label}</p>
    </div>
  );
}
