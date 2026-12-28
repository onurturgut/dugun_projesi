import { headers } from "next/headers";
import { Suspense } from "react";
import Link from "next/link";
import {
  PhysicalCatalogPreview,
  PhysicalCatalogSkeleton,
} from "@/components/marketing/PhysicalCatalogPreview";
import {
  physicalCatalogPath,
  physicalCatalogQuery,
  type PhysicalCatalogQuery,
} from "@/lib/physical-catalog";
import { physicalPreviewAllowed } from "@/lib/server/local-physical-catalog";
import { storefrontPhysicalCatalog } from "@/lib/server/storefront-physical-catalog";
import { notFound } from "next/navigation";
import { ProductsCatalog } from "@/components/marketing/ProductsCatalog";
import type { ProductCategory } from "@/lib/product-collections";

const categories: ProductCategory[] = [
  "tum-urunler",
  "qr-wedding-paketleri",
  "dijital-davetiyeler",
  "loading-ekranlari",
  "qr-kod-tasarimlari",
  "fiziksel-davetiyeler",
  "paketler",
];

export function generateStaticParams() {
  return categories.map((category) => ({ category }));
}

async function CatalogResults({ query, host }: { query: PhysicalCatalogQuery; host: string | null }) {
  const result = await storefrontPhysicalCatalog(host).then((catalog) => catalog.list(query)).catch(() => null);
  return (
    <ProductsCatalog
      category="fiziksel-davetiyeler"
      preview={{
        total: result?.total ?? 0,
        results: <PhysicalCatalogPreview query={query} result={result} local={physicalPreviewAllowed(host)} />,
      }}
    />
  );
}

export default async function ProductCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  if (!categories.includes(category as ProductCategory)) notFound();
  if (category === "fiziksel-davetiyeler") {
    const host = (await headers()).get("host");
    const values = await searchParams;
    if (!physicalPreviewAllowed(host) || values.preview !== "0") {
      const query = physicalCatalogQuery(values);
      return (
        <Suspense
          key={JSON.stringify(query)}
          fallback={<PhysicalCatalogSkeleton />}
        >
          <CatalogResults query={query} host={host} />
        </Suspense>
      );
    }
    return (
      <>
        <ProductsCatalog category={category} />
        <Link href={physicalCatalogPath}>Yerel katalog önizlemesi</Link>
      </>
    );
  }
  return <ProductsCatalog category={category as ProductCategory} />;
}
