import { notFound } from "next/navigation";
import {
  ProductsCatalog,
} from "@/components/marketing/ProductsCatalog";
import type { ProductCategory } from "@/lib/product-collections";

const categories: ProductCategory[] = [
  "tum-urunler",
  "dijital-davetiyeler",
  "loading-ekranlari",
  "qr-kod-tasarimlari",
  "fiziksel-davetiyeler",
  "paketler",
];

export function generateStaticParams() {
  return categories.map((category) => ({ category }));
}

export default async function ProductCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!categories.includes(category as ProductCategory)) notFound();
  return <ProductsCatalog category={category as ProductCategory} />;
}
