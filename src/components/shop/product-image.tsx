import Image from "next/image";
import { ProductArt } from "@/components/art/device";
import type { Product, Variant } from "@/services/catalogue";

/** The photograph for this colour if there is one, otherwise any photograph, otherwise the drawing. */
export function ProductImage({ product, variant, sizes, priority, className = "" }: {
  product: Pick<Product, "name" | "artKey" | "images">; variant: Pick<Variant, "colour" | "colourHex">; sizes: string; priority?: boolean; className?: string;
}) {
  const img = product.images.find((i) => i.colour === variant.colour) ?? product.images[0];
  const alt = [product.name, variant.colour].filter(Boolean).join(" in ");
  return img
    ? <Image src={img.url} alt={img.alt || alt} fill sizes={sizes} preload={priority} className={`object-contain ${className}`} />
    : <ProductArt art={product.artKey} hex={variant.colourHex} title={alt} className={`h-full w-full drop-shadow-[0_18px_24px_rgb(17_17_17/0.16)] ${className}`} />;
}
