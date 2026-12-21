import "server-only";
import { resolvePhysicalInvitationTheme } from "@/components/invitation/engine/themes";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { physicalSaleUnitCents } from "@/lib/physical-invitation-pricing";
import type { PhysicalSupplierPriceRecord } from "@/lib/physical-supplier-price-record";
import {
  physicalImageVersion,
  physicalVariantFilename,
} from "@/lib/physical-image-variants";
import { encodePhysicalImage } from "./physical-image-encoding";
import {
  physicalCatalogPageInfo,
  physicalCollections,
  physicalPageSize,
  physicalPreviewApi,
  type PhysicalCatalogCard,
  type PhysicalCatalogProduct,
  type PhysicalCatalogRepository,
  type PhysicalCollection,
} from "@/lib/physical-catalog";

const inventoryRoot = path.resolve(
  ".physical-invitation-work",
  "inventory-pflev1su",
);

type PreviewPhoto = { filename: string; sha256: string };
type PreviewEntry = { product: PhysicalCatalogProduct; photos: PreviewPhoto[] };

export function physicalPreviewAllowed(host: string | null) {
  return (
    process.env.NODE_ENV === "development" &&
    /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host ?? "")
  );
}

let inventory: Promise<Map<string, PreviewEntry>> | undefined;

function previewInventory() {
  if (process.env.NODE_ENV !== "development")
    throw new Error("Local preview is disabled");
  inventory ??= loadInventory().catch((error: unknown) => {
    inventory = undefined;
    throw error;
  });
  return inventory;
}

async function loadLocalPrices() {
  const file = path.join(
    inventoryRoot,
    "pricing-integration",
    "local-prices.json",
  );
  try {
    const document = JSON.parse(await readFile(file, "utf8")) as {
      prices: PhysicalSupplierPriceRecord[];
    };
    const result = new Map<string, PhysicalSupplierPriceRecord>();
    for (const record of document.prices) {
      const id = record.collection + "-" + record.code;
      if (
        result.has(id) ||
        !Object.hasOwn(physicalCollections, record.collection) ||
        !/^\d{4,6}$/.test(record.code) ||
        record.currency !== "TRY" ||
        record.supplierPackQuantity !== 100 ||
        record.markup !== "1.5" ||
        record.saleUnitCents !== physicalSaleUnitCents(record.supplierPackCents)
      ) {
        throw new Error("Invalid local physical price record");
      }
      result.set(id, record);
    }
    return result;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return new Map<string, PhysicalSupplierPriceRecord>();
  }
}

async function loadInventory() {
  const prices = await loadLocalPrices();
  const collections = Object.keys(physicalCollections) as PhysicalCollection[];
  const groups = await Promise.all(
    collections.map(async (collection) => {
      const filename = path.join(inventoryRoot, collection, "inventory.json");
      const data: {
        candidate_products: Record<string, string[]>;
        files: Array<{
          path: string;
          product_code: string | null;
          classification: string;
          sha256: string;
        }>;
      } = JSON.parse(await readFile(filename, "utf8"));
      const allowed = new Map(
        data.files
          .filter(
            (row) =>
              row.classification === "Product Images" && row.product_code,
          )
          .map((row) => [row.path, row]),
      );
      return Object.entries(data.candidate_products).flatMap(
        ([code, files]): PreviewEntry[] => {
          if (!/^\d{4,6}$/.test(code)) return [];
          const collectionRoot = path.join(inventoryRoot, collection, "source");
          const photos = files
            .filter(
              (file) =>
                allowed.get(file)?.product_code === code &&
                path.resolve(file).startsWith(collectionRoot + path.sep),
            )
            .map((file) => ({
              filename: path.resolve(file),
              sha256: allowed.get(file)!.sha256,
            }));
          if (!photos.length) return [];
          const id = collection + "-" + code;
          const price = prices.get(id);
          const theme = resolvePhysicalInvitationTheme({ collection, code });
          const gallery = photos.map(
            (_, index) => physicalPreviewApi + "?id=" + id + "&image=" + index,
          );
          return [
            {
              photos,
              product: {
                id,
                slug: id,
                collection,
                code,
                name: physicalCollections[collection] + " " + code,
                description: "",
                cover: gallery[0],
                gallery,
                status: "draft",
                digitalTemplate: theme && { id: theme.id, version: theme.version },
                salePriceCents: price?.saleUnitCents ?? null,
                saleVatIncluded: price?.saleVatIncluded ?? null,
                envelopePrintSupported: price?.envelopePrintSupported,
                quantityOptions: [],
                printingOptions: [],
                envelopeOptions: [],
              },
            },
          ];
        },
      );
    }),
  );
  const entries = groups
    .flat()
    .sort(
      (a, b) =>
        a.product.code.localeCompare(b.product.code, "en") ||
        a.product.collection.localeCompare(b.product.collection, "en"),
    );
  return new Map(entries.map((entry) => [entry.product.id, entry]));
}

export const localPhysicalCatalog: PhysicalCatalogRepository = {
  async list(query) {
    const inventory = await previewInventory();
    const matches = [...inventory.values()].filter(
      ({ product }) =>
        (!query.category || product.collection === query.category) &&
        product.code.startsWith(query.code),
    );
    const pagination = physicalCatalogPageInfo(matches.length, query.page);
    const offset = (pagination.page - 1) * physicalPageSize;
    const items = matches
      .slice(offset, offset + physicalPageSize)
      .map(({ product }): PhysicalCatalogCard => {
        const {
          id,
          slug,
          collection,
          code,
          name,
          cover,
          salePriceCents,
          saleVatIncluded,
        } = product;
        return {
          id,
          slug,
          collection,
          code,
          name,
          cover,
          salePriceCents,
          saleVatIncluded,
        };
      });
    return { ...pagination, items };
  },
  async find(id) {
    return (await previewInventory()).get(id)?.product ?? null;
  },
};

export async function physicalPreviewImage(
  id: string,
  index: number,
  width: number,
) {
  const entry = (await previewInventory()).get(id);
  const photo = entry?.photos[index];
  if (!photo || !entry) return null;
  const source = await realpath(
    path.join(inventoryRoot, entry.product.collection, "source"),
  );
  const original = await realpath(photo.filename);
  if (!original.startsWith(source + path.sep)) return null;
  const variantsRoot = path.join(
    inventoryRoot,
    "physical-assets",
    physicalImageVersion,
  );
  const filename = physicalVariantFilename(photo.sha256, width);
  try {
    const staged = await realpath(path.join(variantsRoot, filename));
    if (!staged.startsWith(variantsRoot + path.sep)) return null;
    return await readFile(staged);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return encodePhysicalImage(original, width);
  }
}
