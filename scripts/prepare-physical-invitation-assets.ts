/** Prepare invitation image derivatives and bucket manifests without contacting R2. */
import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  physicalImageVersion,
  physicalImageWidths,
  physicalVariantFilename,
} from "../src/lib/physical-image-variants";
import { physicalCollections } from "../src/lib/physical-catalog";
import { encodePhysicalImage } from "../src/lib/server/physical-image-encoding";

type Placement = {
  collection: string;
  kind: string;
  path: string;
  product_code: string | null;
};
type Asset = {
  sha256: string;
  format: string;
  bytes: number;
  publish_allowed: boolean;
  placements: Placement[];
};
type Source = {
  sha256: string;
  path: string;
  collection: string;
  type: string;
  bytes: number;
};
const project = process.cwd();
const workspace = await realpath(
  path.join(project, ".physical-invitation-work"),
);
const inventoryArgument = process.argv[2];
if (!inventoryArgument)
  throw new Error(
    "Usage: prepare-physical-invitation-assets.ts <local inventory directory>",
  );
const inventory = await realpath(inventoryArgument);
if (!inventory.startsWith(workspace + path.sep))
  throw new Error("Inventory must remain in the ignored local workspace");
const assetsRoot = path.join(inventory, "physical-assets");
const variantsRoot = path.join(assetsRoot, physicalImageVersion);
await mkdir(variantsRoot, { recursive: true });
const { assets } = JSON.parse(
  await readFile(
    path.join(inventory, "design-library", "library.json"),
    "utf8",
  ),
) as {
  assets: Record<string, Asset>;
};

const keyPrefix = "physical-invitations";
const publicCache = "public, max-age=31536000, immutable";
const privateCache = "private, no-store";
const digest = (buffer: Buffer) =>
  createHash("sha256").update(buffer).digest("hex");

function safeExtension(extension: string) {
  return /^\.[a-z0-9]{1,6}$/.test(extension) ? extension : ".bin";
}

function privateKey(
  collection: string,
  kind: string,
  hash: string,
  extension: string,
) {
  physicalVariantFilename(hash, physicalImageWidths.cover);
  if (!Object.hasOwn(physicalCollections, collection))
    throw new Error("Unknown collection");
  return [
    keyPrefix,
    "private",
    collection,
    kind,
    hash + safeExtension(extension),
  ].join("/");
}

const privateObjects = new Map<
  string,
  {
    key: string;
    sha256: string;
    bytes: number;
    sources: string[];
    cacheControl: string;
  }
>();

function addPrivate(source: Source, kind: string, sources = [source.path]) {
  const current = privateObjects.get(source.sha256);
  if (current) {
    current.sources = [...new Set([...current.sources, ...sources])];
    return;
  }
  privateObjects.set(source.sha256, {
    key: privateKey(source.collection, kind, source.sha256, source.type),
    sha256: source.sha256,
    bytes: source.bytes,
    sources,
    cacheControl: privateCache,
  });
}

for (const asset of Object.values(assets)) {
  const lead = asset.placements[0];
  addPrivate(
    { ...lead, sha256: asset.sha256, type: asset.format, bytes: asset.bytes },
    "originals",
    [...new Set(asset.placements.map((item) => item.path))],
  );
}
for (const collection of Object.keys(physicalCollections)) {
  const { source, source_sha256, summary, files } = JSON.parse(
    await readFile(path.join(inventory, collection, "inventory.json"), "utf8"),
  ) as {
    source: string;
    source_sha256: string;
    summary: { source_bytes: number };
    files: Array<Source & { classification: string }>;
  };
  addPrivate(
    {
      path: source,
      sha256: source_sha256,
      bytes: summary.source_bytes,
      collection,
      type: path.extname(source),
    },
    "archives",
  );
  for (const file of files) {
    if (file.classification === "Price Lists")
      addPrivate(file, "supplier-prices");
  }
}

const gallery = Object.values(assets).flatMap((asset) => {
  const placements = asset.placements.filter(
    (entry) => entry.kind === "gallery_photo" && entry.product_code,
  );
  return placements.length ? [{ asset, placements }] : [];
});
let reused = 0;
const tasks = gallery.map(({ asset, placements }) => async () => {
  const [lead] = placements;
  const source = await realpath(path.resolve(project, lead.path));
  if (
    !source.startsWith(inventory + path.sep) ||
    !Object.hasOwn(physicalCollections, lead.collection) ||
    !lead.product_code ||
    !/^\d{4,6}$/.test(lead.product_code)
  ) {
    throw new Error("Invalid gallery source");
  }
  if (digest(await readFile(source)) !== asset.sha256)
    throw new Error("Gallery source changed since inventory");
  const variants = [];
  for (const [size, width] of Object.entries(physicalImageWidths)) {
    const name = physicalVariantFilename(asset.sha256, width);
    const target = path.join(variantsRoot, name);
    let bytes: Buffer;
    try {
      bytes = await readFile(target);
      if ((await sharp(bytes).metadata()).format !== "webp")
        throw new Error("Staged variant is not WebP");
      reused++;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      bytes = await encodePhysicalImage(source, width);
      const temp = target + "." + randomUUID() + ".tmp";
      try {
        await writeFile(temp, bytes, { flag: "wx" });
        await rename(temp, target);
      } finally {
        await rm(temp, { force: true });
      }
    }
    const metadata = await sharp(bytes).metadata();
    if (!metadata.width || metadata.width > width || !metadata.height)
      throw new Error("Invalid staged dimensions");
    const checksum = digest(bytes);
    variants.push({
      size,
      width: metadata.width,
      height: metadata.height,
      sha256: checksum,
      bytes: bytes.length,
      file: path.relative(project, target).split(path.sep).join("/"),
      proposedPublicKey: [
        keyPrefix,
        lead.collection,
        lead.product_code,
        physicalImageVersion,
        size + "-" + checksum + ".webp",
      ].join("/"),
      contentType: "image/webp",
      cacheControl: publicCache,
    });
  }
  return {
    originalSha256: asset.sha256,
    publication: "awaiting_rights_approval",
    placements,
    variants,
  };
});

type Staged = Awaited<ReturnType<(typeof tasks)[number]>>;
const results: Staged[] = new Array(tasks.length);
let next = 0;
const workers = await Promise.allSettled(
  Array.from({ length: 4 }, async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  }),
);
const failure = workers.find((worker) => worker.status === "rejected");
if (failure?.status === "rejected") throw failure.reason;
const summary = {
  galleryPlacements: gallery.reduce(
    (sum, entry) => sum + entry.placements.length,
    0,
  ),
  uniqueGalleryOriginals: gallery.length,
  stagedVariants: results.reduce(
    (sum, record) => sum + record.variants.length,
    0,
  ),
  variantBytes: results.reduce(
    (sum, record) =>
      sum + record.variants.reduce((count, entry) => count + entry.bytes, 0),
    0,
  ),
  originalGalleryBytes: gallery.reduce(
    (sum, entry) => sum + entry.asset.bytes,
    0,
  ),
  privateObjects: privateObjects.size,
  publicObjectsApproved: 0,
};
for (const [file, value] of Object.entries({
  "summary.json": summary,
  "staged-gallery.json": results,
  "private-plan.json": [...privateObjects.values()],
  "public-plan.json": [],
})) {
  await writeFile(
    path.join(assetsRoot, file),
    JSON.stringify(value, null, 2) + "\n",
  );
}
console.log({ ...summary, reused, generated: summary.stagedVariants - reused });
