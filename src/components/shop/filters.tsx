"use client";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition } from "react";
import { CONDITION_LABEL, type Condition } from "@/lib/constants";

type Facets = {
  models: { value: string; label: string }[]; storage: string[]; colours: { name: string; hex: string }[]; conditions: Condition[];
};
type Props = { facets: Facets; sorts: Record<string, string>; total: number; showModels: boolean };

const Group = ({ title, children, open = true }: { title: string; children: React.ReactNode; open?: boolean }) => (
  <details open={open} className="group/g border-b border-line py-5">
    <summary className="flex list-none items-center justify-between text-[15px] font-semibold [&::-webkit-details-marker]:hidden">{title}<ChevronDown className="size-4 transition group-open/g:rotate-180" /></summary>
    <div className="pt-4">{children}</div>
  </details>
);

export function Filters({ facets, sorts, total, showModels }: Props) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [pending, start] = useTransition();
  const sheet = useRef<HTMLDialogElement>(null);
  const push = (next: URLSearchParams) => start(() => router.replace(`${path}${next.size ? `?${next}` : ""}`, { scroll: false }));
  const list = (k: string) => sp.get(k)?.split(",").filter(Boolean) ?? [];
  const toggle = (k: string, v: string) => {
    const n = new URLSearchParams(sp), cur = list(k), nextV = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (nextV.length) n.set(k, nextV.join(",")); else n.delete(k);
    push(n);
  };
  const set = (k: string, v: string | null) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); push(n); };
  const active = ["model", "storage", "colour", "condition"].reduce((n, k) => n + list(k).length, 0) + ["stock", "new", "best", "offers", "min", "max"].filter((k) => sp.get(k)).length;
  const clear = () => { const n = new URLSearchParams(); for (const k of ["q", "sort"]) { const v = sp.get(k); if (v) n.set(k, v); } push(n); };

  const pill = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-soft"}`;
  const flag = (k: string, label: string) => (
    <label className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={sp.get(k) === "1"} onChange={(e) => set(k, e.target.checked ? "1" : null)} />{label}</label>
  );
  const body = (
    <>
      <div className="border-b border-line pb-4">
        {flag("stock", "In stock only")}{flag("new", "New arrivals")}{flag("best", "Best sellers")}{flag("offers", "On offer")}
      </div>
      {showModels && facets.models.length > 1 && (
        <Group title="Model"><div className="max-h-72 overflow-y-auto pr-2">{facets.models.map((m) => (
          <label key={m.value} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={list("model").includes(m.value)} onChange={() => toggle("model", m.value)} />{m.label}</label>
        ))}</div></Group>
      )}
      <Group title="Price (Kwacha)">
        {/* Keyed so the inputs reset when the filters are cleared. */}
        <form key={`${sp.get("min")}-${sp.get("max")}`} className="flex items-center gap-2" onSubmit={(e) => {
          e.preventDefault(); const d = new FormData(e.currentTarget), n = new URLSearchParams(sp);
          for (const k of ["min", "max"]) { const v = String(d.get(k) ?? "").replace(/\D/g, ""); if (v) n.set(k, v); else n.delete(k); }
          push(n);
        }}>
          <input name="min" inputMode="numeric" placeholder="Min" aria-label="Lowest price" defaultValue={sp.get("min") ?? ""} className="field min-h-10 px-3" />
          <input name="max" inputMode="numeric" placeholder="Max" aria-label="Highest price" defaultValue={sp.get("max") ?? ""} className="field min-h-10 px-3" />
          <button className="btn-secondary btn-sm">Apply</button>
        </form>
      </Group>
      {facets.storage.length > 0 && <Group title="Storage"><div className="flex flex-wrap gap-2">{facets.storage.map((v) => <button key={v} type="button" aria-pressed={list("storage").includes(v)} className={pill(list("storage").includes(v))} onClick={() => toggle("storage", v)}>{v}</button>)}</div></Group>}
      {facets.conditions.length > 1 && <Group title="Condition"><div className="flex flex-wrap gap-2">{facets.conditions.map((v) => <button key={v} type="button" aria-pressed={list("condition").includes(v)} className={pill(list("condition").includes(v))} onClick={() => toggle("condition", v)}>{CONDITION_LABEL[v]}</button>)}</div></Group>}
      {facets.colours.length > 0 && <Group title="Colour" open={list("colour").length > 0}><div className="max-h-72 overflow-y-auto pr-2">{facets.colours.map((c) => (
        <label key={c.name} className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-ink" checked={list("colour").includes(c.name)} onChange={() => toggle("colour", c.name)} /><span className="size-4 rounded-full ring-1 ring-black/15" style={{ background: c.hex }} />{c.name}</label>
      ))}</div></Group>}
    </>
  );
  return (
    <>
      <div className="col-span-full mb-6 flex items-center justify-between gap-3">
        <button type="button" className="btn-secondary btn-sm lg:hidden" onClick={() => sheet.current?.showModal()}><SlidersHorizontal className="size-4" />Filters{active > 0 && ` (${active})`}</button>
        <p className="hidden text-sm text-muted lg:block" aria-live="polite">{pending ? "Updating…" : `${total} ${total === 1 ? "product" : "products"}`}{active > 0 && <button type="button" onClick={clear} className="link ml-4">Clear filters</button>}</p>
        <label className="flex items-center gap-2 text-sm"><span className="hidden text-muted sm:inline">Sort by</span>
          <select value={sp.get("sort") ?? "featured"} onChange={(e) => set("sort", e.target.value === "featured" ? null : e.target.value)} aria-label="Sort by" className="field min-h-10 w-auto rounded-full pr-3 text-sm font-medium">
            {Object.entries(sorts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <aside aria-label="Filters" className="hidden lg:block">{body}</aside>
      <dialog ref={sheet} aria-label="Filters" className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full overflow-hidden rounded-t-[1.75rem] bg-white p-0 lg:hidden" onClick={(e) => { if (e.target === sheet.current) sheet.current?.close(); }}>
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between px-5 py-3"><h2 className="text-lg font-semibold">Filters</h2><button type="button" className="grid size-11 place-items-center" aria-label="Close filters" onClick={() => sheet.current?.close()}><X className="size-5" /></button></div>
          <div className="overflow-y-auto px-5">{body}</div>
          <div className="flex gap-3 border-t border-line p-4"><button type="button" className="btn-secondary flex-1" onClick={clear}>Clear</button><button type="button" className="btn-primary flex-1" onClick={() => sheet.current?.close()}>Show {total}</button></div>
        </div>
      </dialog>
    </>
  );
}
