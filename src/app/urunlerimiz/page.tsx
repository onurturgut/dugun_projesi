import type { Metadata } from "next";
import { ProductsCatalog } from "@/components/marketing/ProductsCatalog";

export const metadata: Metadata = {
  title: "Ürünlerimiz",
  description:
    "ShineQR Wedding ekranları, dijital davetiyeler, loading ekranları ve QR kod tasarımları.",
};

export default function ProductsPage() {
  return <ProductsCatalog category="qr-wedding-paketleri" />;
}
