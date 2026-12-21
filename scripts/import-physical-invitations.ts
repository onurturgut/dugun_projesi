/** Validate or import draft physical invitations using only local inputs and an explicit local database. */
import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  realpath,
  writeFile,
  readdir,
  rename,
  rm,
} from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { MongoClient, MongoServerError, type Collection } from "mongodb";
import {
  physicalCatalogCollection,
  physicalCatalogIndexes,
} from "../src/lib/physical-catalog-storage";
import {
  physicalCollections,
  type PhysicalCatalogProduct,
  type PhysicalCollection,
} from "../src/lib/physical-catalog";
import { physicalImageWidths } from "../src/lib/physical-image-variants";
import {
  physicalSaleUnitCents,
  supplierPackQuantity,
} from "../src/lib/physical-invitation-pricing";
import type { PhysicalSupplierPriceRecord } from "../src/lib/physical-supplier-price-record";

type Variant = {
  size: string;
  width: number;
  file: string;
  bytes: number;
  sha256: string;
};
type GalleryEntry = {
  originalSha256: string;
  publication: string;
  placements: Array<{ collection: string; product_code: string; path: string }>;
  variants: Variant[];
};
type Inventory = {
  source_sha256: string;
  candidate_products: Record<string, string[]>;
  files: Array<{
    path: string;
    sha256: string;
    classification: string;
    product_code: string | null;
  }>;
};
type State = "ready" | "inserted" | "existing" | "failed";
type JournalRow = {
  id: string;
  fingerprint: string;
  state: State;
  error?: string;
};
interface ImportedProduct extends PhysicalCatalogProduct {
  createdAt: Date;
  updatedAt: Date;
  importSnapshot: {
    version: 1;
    inventorySha256: string;
    gallerySha256: string[];
    pricing?: {
      listSha256: string;
      listDate: string;
      verification: PhysicalSupplierPriceRecord["verification"];
    };
  };
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    "dry-run": { type: "boolean" },
    "with-pricing": { type: "boolean" },
    collection: { type: "string" },
    "apply-local": { type: "boolean" },
    "apply-atlas": { type: "boolean" },
    "confirm-db": { type: "string" },
    "mongo-port": { type: "string" },
    database: { type: "string" },
    resume: { type: "boolean" },
    "retry-failed": { type: "boolean" },
  },
});
const applyLocal = values["apply-local"] === true;
const applyAtlas = values["apply-atlas"] === true;
const apply = applyLocal || applyAtlas;
const withPricing = values["with-pricing"] === true;
const retryFailed = values["retry-failed"] === true;
if (
  positionals.length !== 1 ||
  (apply && values["dry-run"]) ||
  (applyLocal && applyAtlas) ||
  (values.resume && retryFailed)
) {
  throw new Error(
    "Usage: <inventory> [--dry-run | --apply-local --mongo-port PORT --database test_physical_invitation_NAME | --apply-atlas --confirm-db NAME] [--collection COLLECTION] [--with-pricing] [--resume | --retry-failed]",
  );
}
const filter = values.collection;
if (filter && !Object.hasOwn(physicalCollections, filter))
  throw new Error("Unknown collection");
const collections = (
  filter ? [filter] : Object.keys(physicalCollections)
) as PhysicalCollection[];
const port = Number(values["mongo-port"]);
const database = applyAtlas
  ? (process.env.MONGODB_DB ?? "")
  : (values.database ?? "");
const atlasUri = applyAtlas ? process.env.MONGODB_URI : undefined;
let atlasHost: string | undefined;
if (applyAtlas) {
  if (
    !withPricing ||
    filter ||
    !atlasUri ||
    !database ||
    values["confirm-db"] !== database
  ) {
    throw new Error(
      "Atlas apply requires explicit configured database confirmation and the complete priced draft package",
    );
  }
  const url = new URL(atlasUri);
  if (
    url.protocol !== "mongodb+srv:" ||
    !url.hostname.endsWith(".mongodb.net")
  ) {
    throw new Error("Expected the configured MongoDB Atlas SRV target");
  }
  atlasHost = url.hostname;
} else if (values["confirm-db"]) {
  throw new Error("Database confirmation requires --apply-atlas");
}
if (
  applyLocal &&
  (!/^test_physical_invitation_[a-z0-9_]+$/.test(database) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535)
) {
  throw new Error(
    "Local apply requires an explicit loopback port and test_physical_invitation_* database",
  );
}
if (!applyLocal && (values["mongo-port"] || values.database))
  throw new Error("Database options require --apply-local");

const project = process.cwd();
const work = await realpath(path.join(project, ".physical-invitation-work"));
const inventoryRoot = await realpath(positionals[0]);
if (!inventoryRoot.startsWith(work + path.sep))
  throw new Error("Expected an inventory in the ignored local workspace");
const assetRoot = await realpath(path.join(inventoryRoot, "physical-assets"));
if (!assetRoot.startsWith(inventoryRoot + path.sep))
  throw new Error("Invalid staging path");
const staged = JSON.parse(
  await readFile(path.join(assetRoot, "staged-gallery.json"), "utf8"),
) as GalleryEntry[];
const sha = (bytes: Buffer | string) =>
  createHash("sha256").update(bytes).digest("hex");
const validHash = (hash: string) => /^[a-f0-9]{64}$/.test(hash);
const priceRecords = new Map<string, PhysicalSupplierPriceRecord[]>();
if (withPricing) {
  const priceFile = await realpath(
    path.join(inventoryRoot, "pricing-integration", "local-prices.json"),
  );
  if (!priceFile.startsWith(inventoryRoot + path.sep))
    throw new Error("Invalid pricing path");
  const document = JSON.parse(await readFile(priceFile, "utf8")) as {
    prices: PhysicalSupplierPriceRecord[];
  };
  for (const record of document.prices) {
    const key = record.collection + "-" + record.code;
    const entries = priceRecords.get(key) ?? [];
    entries.push(record);
    priceRecords.set(key, entries);
  }
}
const verifiedPriceLists = new Map<string, Promise<void>>();

async function validatePrice(id: string, collection: PhysicalCollection) {
  const records = priceRecords.get(id);
  if (records?.length !== 1)
    throw new Error("Missing or duplicate supplier price match");
  const [record] = records;
  const { source } = record;
  if (
    record.currency !== "TRY" ||
    record.supplierPackQuantity !== supplierPackQuantity ||
    record.markup !== "1.5" ||
    record.saleUnitCents !== physicalSaleUnitCents(record.supplierPackCents) ||
    !validHash(source.sha256) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(source.listDate) ||
    (record.verification !== "source_matched" &&
      record.verification !== "approved") ||
    (record.saleVatIncluded !== null &&
      typeof record.saleVatIncluded !== "boolean") ||
    typeof record.envelopePrintSupported !== "boolean"
  ) {
    throw new Error("Invalid supplier price record");
  }
  const filename = await realpath(path.resolve(project, source.path));
  if (!filename.startsWith(path.join(inventoryRoot, collection) + path.sep)) {
    throw new Error("Supplier price list leaves the collection");
  }
  const key = JSON.stringify([filename, source.sha256]);
  let checked = verifiedPriceLists.get(key);
  if (!checked) {
    checked = readFile(filename).then((contents) => {
      if (sha(contents) !== source.sha256)
        throw new Error("Supplier price list checksum mismatch");
    });
    verifiedPriceLists.set(key, checked);
  }
  await checked;
  return record;
}

const galleryByPlacement = new Map<string, GalleryEntry[]>();
for (const entry of staged) {
  for (const placement of entry.placements) {
    const key = JSON.stringify([
      placement.collection,
      placement.product_code,
      placement.path,
    ]);
    const previous = galleryByPlacement.get(key) ?? [];
    previous.push(entry);
    galleryByPlacement.set(key, previous);
  }
}
const journalDirectory = path.join(
  inventoryRoot,
  "batch-import",
  applyAtlas
    ? "atlas-" + database + "-" + atlasHost
    : applyLocal
      ? database + "-" + port
      : "dry-run",
);
await mkdir(journalDirectory, { recursive: true });
const selectionName = (filter ?? "all") + (withPricing ? "-priced" : "");
const checkpointDirectory = path.join(
  journalDirectory,
  selectionName + "-checkpoints",
);
const reportPath = path.join(journalDirectory, selectionName + "-report.json");
const checkpoint = new Map<string, JournalRow>();
if (values.resume || retryFailed) {
  for (const name of await readdir(checkpointDirectory)) {
    if (!/^[a-f0-9]{64}\.json$/.test(name)) continue;
    const row = JSON.parse(
      await readFile(path.join(checkpointDirectory, name), "utf8"),
    ) as JournalRow;
    checkpoint.set(row.id, row);
  }
} else {
  await mkdir(checkpointDirectory, { recursive: true });
}
async function writeCheckpoint(record: JournalRow) {
  const filename = path.join(checkpointDirectory, sha(record.id) + ".json");
  const temporary = filename + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temporary, JSON.stringify(record) + "\n", { flag: "wx" });
    await rename(temporary, filename);
  } finally {
    await rm(temporary, { force: true });
  }
}
const verifiedFiles = new Map<string, Promise<void>>();
const progress = {
  considered: 0,
  ready: 0,
  inserted: 0,
  existing: 0,
  failed: 0,
  skipped: 0,
};
const failures: JournalRow[] = [];

async function validateVariant(variant: Variant) {
  const { size, width, sha256, bytes } = variant;
  if (
    !Object.hasOwn(physicalImageWidths, size) ||
    !validHash(sha256) ||
    !Number.isInteger(width) ||
    width < 1 ||
    width > physicalImageWidths[size as keyof typeof physicalImageWidths] ||
    !Number.isInteger(bytes) ||
    bytes < 1
  ) {
    throw new Error("Invalid staged variant metadata");
  }
  const original = await realpath(path.resolve(project, variant.file));
  if (!original.startsWith(assetRoot + path.sep))
    throw new Error("Staged asset leaves the private workspace");
  const key = JSON.stringify([original, sha256, bytes]);
  let checked = verifiedFiles.get(key);
  if (!checked) {
    checked = readFile(original).then((contents) => {
      if (contents.length !== bytes || sha(contents) !== sha256)
        throw new Error("Staged asset size or checksum mismatch");
    });
    verifiedFiles.set(key, checked);
  }
  await checked;
}

async function importProduct(
  store: Collection<ImportedProduct>,
  product: ImportedProduct,
) {
  const key = { collection: product.collection, code: product.code };
  try {
    const result = await store.updateOne(
      key,
      { $setOnInsert: product },
      { upsert: true },
    );
    return result.upsertedCount ? "inserted" : "existing";
  } catch (error) {
    if (
      error instanceof MongoServerError &&
      error.code === 11000 &&
      (await store.findOne(key, { projection: { _id: 1 } }))
    ) {
      return "existing";
    }
    throw error;
  }
}

function checkpointFingerprint(
  collection: PhysicalCollection,
  code: string,
  paths: string[],
  source: Inventory,
) {
  const inputs = (Array.isArray(paths) ? paths : []).map((file) =>
    galleryByPlacement.get(JSON.stringify([collection, code, file])),
  );
  return sha(
    JSON.stringify([
      1,
      source.source_sha256,
      collection,
      code,
      paths,
      inputs,
      withPricing ? priceRecords.get(collection + "-" + code) : null,
    ]),
  );
}

let client: MongoClient | null = null;
if (applyLocal) {
  client = new MongoClient(
    "mongodb://127.0.0.1:" + port + "/?directConnection=true",
    { serverSelectionTimeoutMS: 3000 },
  );
}
if (applyAtlas && atlasUri) {
  try {
    const { resolvedMongoUri } = await import("../src/lib/server/mongo-uri");
    client = new MongoClient(await resolvedMongoUri(atlasUri), {
      serverSelectionTimeoutMS: 15000,
    });
    const db = client.db(database);
    await db.command({ ping: 1 });
    const existing = await db
      .listCollections({ name: physicalCatalogCollection }, { nameOnly: true })
      .hasNext();
    const products = db.collection(physicalCatalogCollection);
    console.log({
      target: database,
      collection: physicalCatalogCollection,
      existing: existing ? await products.countDocuments() : 0,
      alreadyPublished: existing
        ? await products.countDocuments({ status: "published" })
        : 0,
    });
  } catch (error) {
    await client?.close();
    throw new Error(
      "Atlas preflight failed: " +
        (error instanceof Error ? error.name : "unknown error"),
    );
  }
}
try {
  const store = client
    ?.db(database)
    .collection<ImportedProduct>(physicalCatalogCollection);
  if (store) await store.createIndexes(physicalCatalogIndexes);
  for (const collection of collections) {
    const inventory = JSON.parse(
      await readFile(
        path.join(inventoryRoot, collection, "inventory.json"),
        "utf8",
      ),
    ) as Inventory;
    const photoRows = new Map(inventory.files.map((row) => [row.path, row]));
    const candidates = Object.entries(inventory.candidate_products);
    for (const [code, paths] of candidates) {
      const id = collection + "-" + code;
      const fingerprint = checkpointFingerprint(
        collection,
        code,
        paths,
        inventory,
      );
      const previous = checkpoint.get(id);
      progress.considered++;
      let record: JournalRow;
      try {
        const completed =
          previous?.fingerprint === fingerprint && previous.state !== "failed";
        if (
          (retryFailed && previous?.state !== "failed") ||
          (values.resume &&
            completed &&
            (!store ||
              (await store.findOne(
                { collection, code },
                { projection: { _id: 1 } },
              ))))
        ) {
          progress.skipped++;
          continue;
        }
        if (
          !/^\d{4,6}$/.test(code) ||
          !validHash(inventory.source_sha256) ||
          !Array.isArray(paths) ||
          paths.length === 0 ||
          new Set(paths).size !== paths.length
        ) {
          throw new Error("Invalid product code, inventory hash or gallery");
        }
        const gallerySha256 = [];
        for (const file of paths) {
          const row = photoRows.get(file);
          const entries = galleryByPlacement.get(
            JSON.stringify([collection, code, file]),
          );
          if (
            row?.classification !== "Product Images" ||
            row.product_code !== code ||
            !validHash(row.sha256) ||
            entries?.length !== 1 ||
            entries[0].originalSha256 !== row.sha256 ||
            entries[0].publication !== "awaiting_rights_approval"
          ) {
            throw new Error(
              "Missing, ambiguous or mismatched staged gallery entry",
            );
          }
          const variants = entries[0].variants;
          if (
            variants.length !== 3 ||
            new Set(variants.map((variant) => variant.size)).size !== 3
          ) {
            throw new Error("Gallery does not have one variant per size");
          }
          for (const variant of variants) await validateVariant(variant);
          gallerySha256.push(row.sha256);
        }
        if (new Set(gallerySha256).size !== gallerySha256.length)
          throw new Error("Duplicate gallery content");
        const price = withPricing ? await validatePrice(id, collection) : null;
        const now = new Date();
        const product: ImportedProduct = {
          id,
          slug: id,
          collection,
          code,
          name: physicalCollections[collection] + " " + code,
          description: "",
          cover: "",
          gallery: [],
          quantityOptions: [],
          printingOptions: [],
          envelopeOptions: [],
          salePriceCents: price?.saleUnitCents ?? null,
          ...(price
            ? {
                saleVatIncluded: price.saleVatIncluded,
                envelopePrintSupported: price.envelopePrintSupported,
              }
            : {}),
          status: "draft",
          createdAt: now,
          updatedAt: now,
          importSnapshot: {
            version: 1,
            inventorySha256: inventory.source_sha256,
            gallerySha256,
            ...(price
              ? {
                  pricing: {
                    listSha256: price.source.sha256,
                    listDate: price.source.listDate,
                    verification: price.verification,
                  },
                }
              : {}),
          },
        };
        record = {
          id,
          fingerprint,
          state: store ? await importProduct(store, product) : "ready",
        };
      } catch (error) {
        record = {
          id,
          fingerprint,
          state: "failed",
          error: applyAtlas
            ? error instanceof MongoServerError
              ? "MongoDB error " + error.code
              : error instanceof Error
                ? error.message
                : "Unknown error"
            : error instanceof Error
              ? error.message
              : String(error),
        };
        failures.push(record);
      }
      await writeCheckpoint(record);
      progress[record.state]++;
      if (progress.considered % 25 === 0) console.log("Progress", progress);
    }
  }
} catch (error) {
  if (!applyAtlas) throw error;
  const code = error instanceof MongoServerError ? error.code : undefined;
  throw new Error(
    "Atlas batch setup failed: " +
      (error instanceof Error ? error.name : "unknown error") +
      (code ? " (" + code + ")" : ""),
  );
} finally {
  await client?.close();
}
const report = {
  mode: applyAtlas
    ? "atlas-draft-apply"
    : applyLocal
      ? "local-apply"
      : "dry-run",
  withPricing,
  collections,
  ...progress,
  failures,
};
await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(report);
if (failures.length) process.exitCode = 1;
