import Link from "next/link";
import { CONDITION_LABEL } from "@/lib/constants";
import { formatK } from "@/lib/money";
import { storageSize } from "@/lib/variant";
import { priceOf, type Listing } from "@/services/catalogue";
import { AddToBag } from "./add-to-bag";
import { ProductImage } from "./product-image";

export function StockText({ stock }: { stock: number }) {
  return stock === 0 ? <span className="text-soft">Sold out</span>
    : stock <= 2 ? <span className="text-warn">Only {stock} left</span> : <span className="text-good">In stock</span>;
}

export function ProductCard({ item, priority }: { item: Listing; priority?: boolean }) {
  const { product, variant, matching } = item;
  const href = `/products/${product.slug}?v=${variant.id}`;
  const storages = [...new Set(matching.flatMap((v) => v.storage ?? []))].sort((a, b) => storageSize(a) - storageSize(b));
  const colours = [...new Map(matching.filter((v) => v.colour).map((v) => [v.colour, v.colourHex])).entries()];
  const price = priceOf(variant);
  const many = matching.some((v) => priceOf(v) !== price);
  return (
    <article className="group relative flex flex-col">
      <div className="card relative aspect-[4/5] overflow-hidden px-5 pt-12 pb-6 sm:px-8 sm:pt-14 sm:pb-8">
        <div className="relative h-full w-full transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.035]">
          <ProductImage product={product} variant={variant} sizes="(min-width:1024px) 300px, (min-width:640px) 45vw, 46vw" priority={priority} />
        </div>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 sm:top-4 sm:left-4">
          {variant.promoPrice != null && <span className="chip bg-brand text-white">Offer</span>}
          {product.isNewArrival && variant.promoPrice == null && <span className="chip bg-white text-ink">New</span>}
          {product.isSample && <span className="chip bg-[#ffe9b8] text-[#5c3c00]">Sample</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <h3 className="text-[15px] font-semibold sm:text-lg">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-card">{product.name}</Link>
        </h3>
        <p className="mt-1 text-[13px] text-muted sm:text-sm">
          {[storages.length > 1 ? `${storages[0]} to ${storages.at(-1)}` : storages[0], CONDITION_LABEL[variant.condition]].filter(Boolean).join(" · ")}
        </p>
        {colours.length > 0 && (
          <p className="mt-2.5 flex items-center gap-1.5" aria-label={`Colours: ${colours.map(([n]) => n).join(", ")}`}>
            {colours.slice(0, 5).map(([name, hex]) => <span key={name} className="size-3 rounded-full ring-1 ring-black/15" style={{ background: hex ?? "#ccc" }} />)}
            {colours.length > 5 && <span className="text-xs text-muted">+{colours.length - 5}</span>}
          </p>
        )}
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-[15px] font-medium tabular-nums sm:text-base">
          <span>{many && <span className="font-normal text-muted">From </span>}{formatK(price)}</span>
          {variant.promoPrice != null && <s className="text-sm font-normal text-muted"><span className="sr-only">Was </span>{formatK(variant.price)}</s>}
        </p>
        <p className="mt-0.5 text-[13px]"><StockText stock={variant.stock} /></p>
        <div className="relative z-10 mt-auto grid gap-2 pt-4 xl:grid-cols-2">
          <AddToBag variantId={variant.id} disabled={variant.stock === 0} className="btn-primary btn-sm" label={`Add ${product.name} ${variant.storage ?? ""} to bag`} />
          <Link href={href} className="btn-secondary btn-sm">View Details</Link>
        </div>
      </div>
    </article>
  );
}

export const ProductGrid = ({ items }: { items: Listing[] }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
    {items.map((i, n) => <ProductCard key={i.product.id} item={i} priority={n < 2} />)}
  </div>
);
