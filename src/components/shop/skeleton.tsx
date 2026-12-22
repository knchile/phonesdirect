export function ListingSkeleton() {
  return (
    <div className="wrap" role="status" aria-label="Loading">
      <div className="mt-16 mb-14 h-14 w-72 animate-pulse rounded-2xl bg-mist" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i}><div className="card aspect-[4/5] animate-pulse" /><div className="mt-4 h-5 w-2/3 animate-pulse rounded bg-mist" /><div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-mist" /></div>)}</div>
    </div>
  );
}
