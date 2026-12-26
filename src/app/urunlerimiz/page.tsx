import type { Metadata } from "next";
import { ProductsCatalog } from "@/components/marketing/ProductsCatalog";

export const metadata: Metadata = {
  title: "Ürünlerimiz",
  description:
    "ShineQR Dijital Anı koleksiyonlarını ve dijital davetiye tasarımlarını inceleyin.",
};

export default function ProductsPage() {
  return <ProductsCatalog category="tum-urunler" />;
}
