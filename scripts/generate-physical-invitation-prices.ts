/** Create a private local price snapshot from the reconciled supplier lists. */
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  physicalCollections,
  type PhysicalCollection,
} from "../src/lib/physical-catalog";
import {
  physicalSaleUnitCents,
  supplierPackQuantity,
} from "../src/lib/physical-invitation-pricing";
import type { PhysicalSupplierPriceRecord } from "../src/lib/physical-supplier-price-record";

const root = process.cwd();
const workspace = await realpath(path.join(root, ".physical-invitation-work"));
if (!process.argv[2]) throw new Error("Expected the local inventory directory");
const inventory = await realpath(process.argv[2]);
if (!inventory.startsWith(workspace + path.sep))
  throw new Error("Keep supplier pricing in the ignored workspace");
const review = JSON.parse(
  await readFile(
    path.join(inventory, "pricing-review/supplier-cost-review.json"),
    "utf8",
  ),
) as {
  collections: Record<
    PhysicalCollection,
    {
      source: string;
      source_sha256: string;
      separate_print_and_seal_costs: unknown;
    }
  >;
  rows: Array<{
    collection: PhysicalCollection;
    product_code: string;
    inventory_match: boolean;
    currency: string;
    quantity: number;
    list_date: string;
    valid_until: string | null;
    supplier_pack_cost_cents: number;
    supplier_unit_cost_try_exact: string;
    vat_included: boolean | null;
    envelope_descriptor: string;
  }>;
};
const prices: PhysicalSupplierPriceRecord[] = [];
const blocked: string[] = [];
const unmatched = review.rows
  .filter((row) => !row.inventory_match)
  .map((row) => ({ collection: row.collection, code: row.product_code }));
const normalize = (text: string) => text.toLowerCase().replaceAll("ı", "i");

for (const collection of Object.keys(
  physicalCollections,
) as PhysicalCollection[]) {
  const reference = review.collections[collection];
  const source = await realpath(path.resolve(root, reference.source));
  if (
    !source.startsWith(path.join(inventory, collection) + path.sep) ||
    createHash("sha256")
      .update(await readFile(source))
      .digest("hex") !== reference.source_sha256
  ) {
    throw new Error("Supplier list changed or points outside its collection");
  }
  const manifest = JSON.parse(
    await readFile(path.join(inventory, collection, "inventory.json"), "utf8"),
  ) as {
    candidate_products: Record<string, string[]>;
  };
  const rows = new Map<string, typeof review.rows>();
  for (const row of review.rows.filter(
    (item) => item.collection === collection && item.inventory_match,
  )) {
    const sameCode = rows.get(row.product_code) ?? [];
    sameCode.push(row);
    rows.set(row.product_code, sameCode);
  }
  for (const code of Object.keys(manifest.candidate_products).sort()) {
    const candidates = rows.get(code);
    const row = candidates?.length === 1 ? candidates[0] : undefined;
    if (
      !row ||
      row.currency !== "TRY" ||
      row.quantity !== supplierPackQuantity ||
      !Number.isSafeInteger(row.supplier_pack_cost_cents) ||
      row.supplier_pack_cost_cents <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.list_date)
    ) {
      blocked.push(collection + "/" + code);
      continue;
    }
    const pack = BigInt(row.supplier_pack_cost_cents);
    const exactUnitCost =
      pack / 10_000n + "." + (pack % 10_000n).toString().padStart(4, "0");
    if (row.supplier_unit_cost_try_exact !== exactUnitCost)
      throw new Error("Reconciled unit cost disagrees with the package amount");
    prices.push({
      collection,
      code,
      currency: "TRY",
      supplierPackQuantity,
      supplierPackCents: row.supplier_pack_cost_cents,
      supplierUnitCostTryExact: exactUnitCost,
      markup: "1.5",
      saleUnitCents: physicalSaleUnitCents(row.supplier_pack_cost_cents),
      source: {
        path: reference.source,
        sha256: reference.source_sha256,
        listDate: row.list_date,
      },
      supplierVatIncluded: row.vat_included,
      saleVatIncluded: null,
      validUntil: row.valid_until,
      verification: "source_matched",
      envelopeDescriptor: row.envelope_descriptor,
      envelopePrintSupported: normalize(row.envelope_descriptor) !== "zarfsiz",
    });
  }
}
const summary = {
  priced: prices.length,
  blocked,
  unmatched,
  supplierVatUnknown: prices.filter((row) => row.supplierVatIncluded === null)
    .length,
  saleVatUnknown: prices.filter((row) => row.saleVatIncluded === null).length,
  validityUnknown: prices.filter((row) => row.validUntil === null).length,
  envelopePrintHidden: prices.filter((row) => !row.envelopePrintSupported)
    .length,
  approvedProductSurcharges: 0,
  supplierListsWithSeparateTariffs: Object.entries(review.collections)
    .filter(([, value]) => value.separate_print_and_seal_costs)
    .map(([collection]) => collection),
  collections: Object.fromEntries(
    Object.keys(physicalCollections).map((collection) => [
      collection,
      prices.filter((row) => row.collection === collection).length,
    ]),
  ),
};
const output = path.join(inventory, "pricing-integration");
await mkdir(output, { recursive: true });
await writeFile(
  path.join(output, "local-prices.json"),
  JSON.stringify({ summary, prices }, null, 2) + "\n",
);
const csv = [
  "collection;code;unit_sale_cents;total_at_50_cents;total_at_100_cents;total_at_1000_cents;envelope_print;vat;valid_until",
  ...prices.map((row) =>
    [
      row.collection,
      row.code,
      row.saleUnitCents,
      row.saleUnitCents * 50,
      row.saleUnitCents * 100,
      row.saleUnitCents * 1000,
      row.envelopePrintSupported ? "pending_product_verification" : "hidden",
      "unconfirmed",
      row.validUntil ?? "",
    ].join(";"),
  ),
].join("\n");
await writeFile(
  path.join(output, "sale-price-review.csv"),
  "\uFEFF" + csv + "\n",
);
console.log(summary);
if (blocked.length) process.exitCode = 1;
