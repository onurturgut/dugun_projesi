import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/marketing/ProductDetail";
import { catalogs, productSlug, type ProductCategory } from "@/lib/product-collections";

export function generateStaticParams() {
  return Object.entries(catalogs).flatMap(([category, catalog]) =>
    catalog.items.map((item) => ({ category, product: productSlug(item.name) })),
  );
}

export default async function ProductDetailPage({ params }: { params: Promise<{ category: string; product: string }> }) {
  const { category, product } = await params;
  const catalog = catalogs[category as ProductCategory];
  if (!catalog) notFound();
  const item = catalog.items.find((candidate) => productSlug(candidate.name) === product);
  if (!item) notFound();
  return <ProductDetail category={category as ProductCategory} item={item} />;
}
