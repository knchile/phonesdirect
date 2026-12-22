import { Plus, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { removeSampleData, toggleFeatured } from "@/app/actions/admin";
import { one, Panel, Table, Title } from "@/components/admin/bits";
import { QuickForm } from "@/components/admin/ui";
import { ProductImage } from "@/components/shop/product-image";
import { requireAdmin } from "@/lib/auth";
import { formatK } from "@/lib/money";
import { getAdminProducts, leadVariant, priceOf } from "@/services/catalogue";

export const metadata: Metadata = { title: "Products" };
export default async function Page({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp, "q"), st = one(sp, "status");
  const list = await getAdminProducts(q, st === "draft" || st === "active" || st === "archived" ? st : undefined);
  return (
    <>
      <Title action={<Link href="/admin/products/new" className="btn-primary btn-sm"><Plus className="size-4" />Add product</Link>}>Products</Title>
      {list.some((p) => p.isSample) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#ffe9b8] px-5 py-3 text-sm text-[#5c3c00]"><span>Sample products are visible in the shop. Remove them before you open.</span><QuickForm action={removeSampleData} values={{}} className="btn-secondary btn-sm" confirm="Delete every sample product? Your own products are kept.">Remove sample data</QuickForm></div>}
      <Panel>
        <form className="mb-5 flex flex-wrap gap-3"><input name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className="field min-h-10 max-w-xs text-sm" /><select name="status" defaultValue={st ?? ""} aria-label="Status" className="field min-h-10 w-auto text-sm"><option value="">Active and drafts</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select><button className="btn-secondary btn-sm">Search</button></form>
        <Table head={["Product", "Category", "From", "Stock", "Status", "Featured"]} empty={!list.length && "No products found. Add your first iPhone."}>
          {list.map((p) => {
            const lead = leadVariant(p.variants), stock = p.variants.reduce((n, v) => n + v.stock, 0);
            return <tr key={p.id}>
              <td><Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 font-medium hover:text-brand">{lead && <span className="relative block size-12 shrink-0 rounded-lg bg-mist p-1.5"><span className="relative block h-full"><ProductImage product={p} variant={lead} sizes="48px" /></span></span>}<span>{p.name}{p.isSample && <span className="chip ml-2 bg-[#ffe9b8] text-[#5c3c00]">Sample</span>}</span></Link></td>
              <td className="text-muted">{p.category.name}</td><td className="tabular-nums">{lead ? formatK(priceOf(lead)) : "No price"}</td><td className={`tabular-nums ${stock ? "" : "text-bad"}`}>{stock || "Sold out"}</td>
              <td className="capitalize">{p.status}</td>
              <td><QuickForm action={toggleFeatured} values={{ id: p.id, on: p.isFeatured ? "0" : "1" }} className="grid size-10 place-items-center rounded-full hover:bg-mist" label={p.isFeatured ? `Stop featuring ${p.name}` : `Feature ${p.name} on the homepage`}><Star className={`size-5 ${p.isFeatured ? "fill-brand text-brand" : "text-soft"}`} /></QuickForm></td>
            </tr>;
          })}
        </Table>
      </Panel>
    </>
  );
}
