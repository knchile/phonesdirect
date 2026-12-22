import { formatK } from "@/lib/money";
import { dateOnly } from "@/lib/dates";

/** One series, so one colour and no legend. Hover or focus a day for its value. */
export function SalesChart({ data }: { data: { day: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value));
  if (!max) return <p className="py-14 text-center text-sm text-muted">Verified sales will appear here day by day.</p>;
  return (
    <div>
      <p className="mb-2 text-xs text-muted tabular-nums">Highest day {formatK(max)}</p>
      <ol className="flex h-44 items-end gap-[3px] border-b border-line">
        {data.map((d) => (
          <li key={d.day} tabIndex={0} aria-label={`${dateOnly(d.day)}: ${formatK(d.value)}`} className="group relative flex h-full flex-1 items-end">
            <span className="w-full rounded-t-[3px] bg-brand transition group-hover:bg-[#5a48b0]" style={{ height: d.value ? `${Math.max(2, (d.value / max) * 100)}%` : 0 }} />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white group-hover:block group-focus:block">{dateOnly(d.day)}: {formatK(d.value)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 flex justify-between text-xs text-muted"><span>{dateOnly(data[0].day)}</span><span>Today</span></p>
    </div>
  );
}
