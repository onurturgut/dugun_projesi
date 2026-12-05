import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductLandingPage, productLandingSlugs, type ProductLandingSlug } from "@/components/marketing/ProductLandingPage";

export function generateStaticParams() { return productLandingSlugs.map((category) => ({ category })); }

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  if (!productLandingSlugs.includes(category as ProductLandingSlug)) return {};
  return { title: `${category.replaceAll("-", " ")} | ShineQR`, description: "ShineQR ürün deneyimini ve tasarım koleksiyonlarını keşfedin." };
}

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!productLandingSlugs.includes(category as ProductLandingSlug)) notFound();
  return <ProductLandingPage slug={category as ProductLandingSlug} />;
}
