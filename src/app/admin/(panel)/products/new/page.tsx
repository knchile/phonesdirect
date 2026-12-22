import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/services/catalogue";

export const metadata: Metadata = { title: "Add a Product" };
export default async function Page() {
  await requireAdmin();
  const categories = await getCategories();
  return <ProductEditor categories={categories} initial={{
    id: null, name: "", slug: "", kind: "iphone", categoryId: categories.find((c) => c.kind === "iphone")?.id ?? "", artKey: "pro-square", tagline: "", description: "", specs: [], status: "active",
    isFeatured: false, isNewArrival: false, isBestSeller: false, isSample: false, seoTitle: "", seoDescription: "", variants: [], images: [],
  }} />;
}
