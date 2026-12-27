import { publicCatalogs, productSlug, type ProductCategory } from "@/lib/product-collections";

const categoryLabels: Record<string, string> = {
  "tum-urunler": "Tüm ürünler",
  "qr-wedding-paketleri": "Dijital Anı",
  "wedding-ekranlari": "Wedding ekranları",
  "dijital-davetiyeler": "Dijital davetiyeler",
  "loading-ekranlari": "Loading ekranları",
  "qr-kod-tasarimlari": "QR kod tasarımları",
  "fiziksel-davetiyeler": "Fiziksel davetiyeler",
  paketler: "Paketler",
};

export function favoriteProduct(category: string, slug: string) {
  const item = publicCatalogs[category as ProductCategory]?.items.find(
    (entry) => productSlug(entry.name) === slug,
  );
  const name = item?.name ?? slug
    .split("-")
    .filter(Boolean)
    .map((part) => `${part[0]?.toLocaleUpperCase("tr-TR")}${part.slice(1)}`)
    .join(" ");
  return { name, image: item?.image, label: categoryLabels[category] || category };
}
