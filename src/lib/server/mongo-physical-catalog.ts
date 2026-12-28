import "server-only";
import type { Collection, Filter } from "mongodb";
import { db } from "./db";
import { physicalCatalogCollection } from "@/lib/physical-catalog-storage";
import {
  physicalCatalogPageInfo,
  physicalPageSize,
  type PhysicalCatalogCard,
  type PhysicalCatalogProduct,
  type PhysicalCatalogRepository,
} from "@/lib/physical-catalog";

export {
  physicalCatalogCollection,
  physicalCatalogIndexes,
} from "@/lib/physical-catalog-storage";

const cardProjection = {
  _id: 0,
  id: 1,
  slug: 1,
  collection: 1,
  code: 1,
  name: 1,
  cover: 1,
  salePriceCents: 1,
  saleVatIncluded: 1,
} as const;

export const publishedPhysicalFilter = { status: "published", salePriceCents: { $gt: 0 }, saleVatIncluded: true } as const;

export async function publishedPhysicalCatalog() {
  return mongoPhysicalCatalog((await db()).collection<PhysicalCatalogProduct>(physicalCatalogCollection));
}

export function mongoPhysicalCatalog(
  products: Collection<PhysicalCatalogProduct>,
): PhysicalCatalogRepository {
  return {
    async list(query) {
      const filter: Filter<PhysicalCatalogProduct> = { ...publishedPhysicalFilter };
      if (query.category) filter.collection = query.category;
      if (query.code && !/^\d+$/.test(query.code)) {
        return { ...physicalCatalogPageInfo(0, query.page), items: [] };
      }
      if (query.code) filter.code = { $regex: "^" + query.code };
      const pagination = physicalCatalogPageInfo(
        await products.countDocuments(filter),
        query.page,
      );
      const items = await products
        .find<PhysicalCatalogCard>(filter, { projection: cardProjection })
        .sort({ code: 1, collection: 1 })
        .skip((pagination.page - 1) * physicalPageSize)
        .limit(physicalPageSize)
        .toArray();
      return { ...pagination, items };
    },
    find(slug) {
      return products.findOne(
        { ...publishedPhysicalFilter, slug },
        {
          projection: {
            ...cardProjection,
            description: 1,
            gallery: 1,
            quantityOptions: 1,
            printingOptions: 1,
            envelopeOptions: 1,
            digitalTemplate: 1,
            envelopePrintSupported: 1,
            approvedFixedSurchargesCents: 1,
            status: 1,
          },
        },
      );
    },
  };
}
