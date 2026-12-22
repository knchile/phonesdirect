import Link from "next/link";
import { whatsappUrl } from "@/lib/phone";
import { applyFilters, facets, parseFilters, SORTS, type Product } from "@/services/catalogue";
import { getSettings } from "@/services/settings";
import { Filters } from "./filters";
import { ProductGrid } from "./product-card";

export async function Listing({ products, searchParams, showModels = true }: { products: Product[]; searchParams: Record<string, string | string[] | undefined>; showModels?: boolean }) {
  const items = applyFilters(products, parseFilters(searchParams));
  const s = await getSettings();
  return (
    <div className="grid gap-x-12 lg:grid-cols-[230px_1fr]">
      <Filters facets={facets(products)} sorts={SORTS} total={items.length} showModels={showModels} />
      {items.length ? (
        <div className="[&>div]:xl:grid-cols-3"><ProductGrid items={items} /></div>
      ) : (
        <div className="card self-start px-6 py-20 text-center">
          <h2 className="text-xl font-semibold">{products.length ? "Nothing matches those filters" : "Nothing listed here right now"}</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted">Tell us the model, storage and colour you want and we will let you know if we can get it.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a className="btn-primary" href={whatsappUrl(s.whatsapp, `Hello ${s.storeName}, I am looking for: `)} target="_blank" rel="noopener">Ask on WhatsApp</a>
            <Link href="/iphones" className="btn-secondary">See all iPhones</Link>
          </div>
        </div>
      )}
    </div>
  );
}
export const PageHead = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="pt-12 pb-10 sm:pt-20 sm:pb-14">
    <h1 className="text-4xl font-semibold sm:text-6xl">{title}</h1>
    {children && <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">{children}</p>}
  </div>
);
