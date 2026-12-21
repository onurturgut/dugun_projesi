/** Verify staged images, optionally upload to the configured bucket after checking public access. */
import { createHash } from "node:crypto";
import { readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { physicalCollections } from "../src/lib/physical-catalog";

type Placement = { collection: string; product_code: string; path: string };
type Variant = {
  size: string;
  file: string;
  bytes: number;
  sha256: string;
  contentType: string;
};
type GalleryEntry = {
  originalSha256: string;
  publication: string;
  placements: Placement[];
  variants: Variant[];
};
type ObjectPlan = { key: string; variant: Variant };

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "confirm-bucket": { type: "string" } },
});
if (positionals.length !== 1)
  throw new Error("Usage: <inventory> [--confirm-bucket NAME]");
const workspace = await realpath(".physical-invitation-work");
const inventory = await realpath(positionals[0]);
if (!inventory.startsWith(workspace + path.sep))
  throw new Error("Expected a private local inventory");
const root = await realpath(path.join(inventory, "physical-assets"));
if (!root.startsWith(inventory + path.sep))
  throw new Error("Invalid staging directory");
const entries = JSON.parse(
  await readFile(path.join(root, "staged-gallery.json"), "utf8"),
) as GalleryEntry[];
const publicPlan = JSON.parse(
  await readFile(path.join(root, "public-plan.json"), "utf8"),
);
if (!Array.isArray(publicPlan) || publicPlan.length !== 0)
  throw new Error("Expected a private-only upload package");
const hash = (value: Buffer) =>
  createHash("sha256").update(value).digest("hex");
const objects = new Map<string, ObjectPlan>();
const mapping = [];
const variantCount = entries.reduce(
  (count, entry) => count + entry.variants.length,
  0,
);
for (const entry of entries) {
  const lead = entry.placements[0];
  if (
    !lead ||
    !Object.hasOwn(physicalCollections, lead.collection) ||
    !/^\d{4,6}$/.test(lead.product_code) ||
    !/^[a-f0-9]{64}$/.test(entry.originalSha256) ||
    entry.publication !== "awaiting_rights_approval" ||
    entry.variants.length !== 3 ||
    new Set(entry.variants.map((v) => v.size)).size !== 3
  ) {
    throw new Error("Invalid private gallery plan");
  }
  const variants = entry.variants.map((variant) => {
    if (
      !/^[a-f0-9]{64}$/.test(variant.sha256) ||
      variant.contentType !== "image/webp" ||
      !["cover", "thumb", "detail"].includes(variant.size) ||
      !Number.isSafeInteger(variant.bytes) ||
      variant.bytes < 1
    ) {
      throw new Error("Invalid WebP variant");
    }
    const current = objects.get(variant.sha256);
    if (current && current.variant.bytes !== variant.bytes)
      throw new Error("Inconsistent variant size");
    const key =
      current?.key ??
      [
        "physical-invitations",
        "private",
        lead.collection,
        lead.product_code,
        "webp-v1",
        variant.sha256 + ".webp",
      ].join("/");
    if (!current) objects.set(variant.sha256, { key, variant });
    return { size: variant.size, key, sha256: variant.sha256 };
  });
  mapping.push({
    originalSha256: entry.originalSha256,
    placements: entry.placements,
    variants,
  });
}

async function checkedBody(variant: Variant) {
  const resolved = await realpath(variant.file);
  if (!resolved.startsWith(root + path.sep))
    throw new Error("Image leaves the private staging directory");
  const buffer = await readFile(resolved);
  if (
    buffer.length !== variant.bytes ||
    hash(buffer) !== variant.sha256 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    throw new Error("WebP integrity check failed");
  }
  return buffer;
}

async function assertPrivateBucket(bucket: string) {
  const account = process.env.R2_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN ?? process.env.CF_API_TOKEN;
  if (!account || !token)
    throw new Error(
      "Cloudflare management token is missing; bucket privacy cannot be verified",
    );
  const base =
    "https://api.cloudflare.com/client/v4/accounts/" +
    encodeURIComponent(account) +
    "/r2/buckets/" +
    encodeURIComponent(bucket) +
    "/domains/";
  const get = async (suffix: string) => {
    const response = await fetch(base + suffix, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    const body = await response.json();
    if (!response.ok || body.success !== true)
      throw new Error(
        "Cloudflare privacy verification failed with HTTP " + response.status,
      );
    return body.result;
  };
  const [managed, custom] = await Promise.all([get("managed"), get("custom")]);
  if (
    managed?.enabled !== false ||
    !Array.isArray(custom?.domains) ||
    custom.domains.some(
      (domain: { enabled?: boolean }) => domain.enabled !== false,
    )
  ) {
    throw new Error(
      "Bucket public access is enabled or could not be ruled out",
    );
  }
}

async function main() {
  const requestedBucket = values["confirm-bucket"];
  const summary = {
    originals: entries.length,
    variants: variantCount,
    uniqueObjects: objects.size,
  };
  if (!requestedBucket) {
    for (const { variant } of objects.values()) await checkedBody(variant);
    await writeFile(
      path.join(root, "r2-private-upload-plan.json"),
      JSON.stringify({ summary, mapping }, null, 2) + "\n",
    );
    console.log({ mode: "validation-only", ...summary });
    return;
  }
  if (requestedBucket !== process.env.R2_BUCKET_NAME)
    throw new Error(
      "Requested bucket does not match the configured private storage target",
    );
  await assertPrivateBucket(requestedBucket);
  const { storage } = await import("../src/lib/server/r2");
  const { client, bucket } = storage();
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    let uploaded = 0;
    let reused = 0;
    const failures = [];
    const jobs = [...objects.values()];
    let position = 0;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (position < jobs.length) {
          const { key, variant } = jobs[position++];
          try {
            const body = await checkedBody(variant);
            try {
              await client.send(
                new PutObjectCommand({
                  Bucket: bucket,
                  Key: key,
                  Body: body,
                  ContentType: "image/webp",
                  CacheControl: "private, no-store",
                  IfNoneMatch: "*",
                  Metadata: { sha256: variant.sha256 },
                }),
              );
              uploaded++;
            } catch (error) {
              if (
                !(error instanceof S3ServiceException) ||
                error.$metadata.httpStatusCode !== 412
              )
                throw error;
              reused++;
            }
            const current = await client.send(
              new HeadObjectCommand({ Bucket: bucket, Key: key }),
            );
            if (
              current.ContentLength !== variant.bytes ||
              current.Metadata?.sha256 !== variant.sha256 ||
              current.ContentType !== "image/webp" ||
              current.CacheControl !== "private, no-store"
            ) {
              throw new Error(
                "Existing object does not match the approved private upload plan",
              );
            }
          } catch (error) {
            failures.push({
              key,
              error:
                error instanceof S3ServiceException
                  ? "R2 HTTP " + error.$metadata.httpStatusCode
                  : error instanceof Error
                    ? error.message
                    : "Unknown error",
            });
          }
        }
      }),
    );
    const report = { bucket, ...summary, uploaded, reused, failures };
    await writeFile(
      path.join(root, "r2-private-upload-report.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    console.log({
      bucket,
      ...summary,
      uploaded,
      reused,
      failed: failures.length,
    });
    if (failures.length) process.exitCode = 1;
  } finally {
    client.destroy();
  }
}
await main().catch((error) => {
  console.error(
    error instanceof S3ServiceException
      ? "R2 request failed with HTTP " + error.$metadata.httpStatusCode
      : error instanceof Error
        ? error.message
        : "Upload stopped",
  );
  process.exitCode = 1;
});
