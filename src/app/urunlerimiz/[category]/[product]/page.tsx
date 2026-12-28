import Link from "next/link";
import { resolvePhysicalInvitationTheme, themeKey } from "@/components/invitation/engine/themes";
import { headers } from "next/headers";
import { physicalCollections } from "@/lib/physical-catalog";
import {
  physicalPreviewAllowed,
} from "@/lib/server/local-physical-catalog";
import { storefrontPhysicalCatalog } from "@/lib/server/storefront-physical-catalog";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/marketing/ProductDetail";
import {
  archivedCatalogs,
  publicCatalogs as catalogs,
  productSlug,
  type ProductCategory,
} from "@/lib/product-collections";

export function generateStaticParams() {
  return Object.entries(catalogs).flatMap(([category, catalog]) =>
    catalog.items.map((item) => ({
      category,
      product: productSlug(item.name),
    })),
  );
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ category: string; product: string }>;
}) {
  const { category, product } = await params;
  const catalog = catalogs[category as ProductCategory];
  if (!catalog) notFound();
  const item = catalog.items.find(
    (candidate) => productSlug(candidate.name) === product,
  );
  if (category === "fiziksel-davetiyeler") {
    const host = (await headers()).get("host");
    const physical = await (await storefrontPhysicalCatalog(host)).find(product);
    if (physical) {
      const detail = {
        productCode: physical.code,
        name: physical.name,
        collection: physical.collection,
        image: physical.cover,
        gallery: physical.gallery,
        style: physicalCollections[physical.collection],
        description:
          physical.description ||
          `Ürün kodu ${physical.code} · ${physicalCollections[physical.collection]}`,
        tags: [],
        accent: "",
        surfaces: {
          physical: physical.cover,
          wedding: "",
          invitation: "",
          loading: "",
          presentation: "",
        },
      };
      const digitalTheme = resolvePhysicalInvitationTheme(physical);
      return (
        <>
          <ProductDetail
            key={physical.slug}
            category={category}
            item={detail}
            localPreview={physicalPreviewAllowed(host)}
            physicalProduct={{
              slug: physical.slug,
              collection: physical.collection,
              code: physical.code,
              salePriceCents: physical.salePriceCents,
              saleVatIncluded: physical.saleVatIncluded,
              envelopePrintSupported: physical.envelopePrintSupported,
              approvedFixedSurchargesCents: physical.approvedFixedSurchargesCents,
              quantityOptions: physical.quantityOptions,
              printingOptions: physical.printingOptions,
              envelopeOptions: physical.envelopeOptions,
            }}
          />
          {digitalTheme && <Link href={`/davetiye-onizleme/${themeKey(digitalTheme)}`}>Dijital davetiyeyi önizle</Link>}
        </>
      );
    }
    const legacy = physicalPreviewAllowed(host) && archivedCatalogs[category].items.find(
      (entry) =>
        entry.collection === "altin-damask-v1" &&
        productSlug(entry.name) === product,
    );
    if (legacy) return <ProductDetail category={category} item={legacy} />;
  }
  if (!item) notFound();
  return <ProductDetail category={category as ProductCategory} item={item} />;
}
