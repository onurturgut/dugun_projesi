import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, realpath, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { MongoClient } from "mongodb";
import { physicalCatalogCollection } from "../src/lib/physical-catalog-storage";

const inventory = await realpath(
  process.argv[2] ?? ".physical-invitation-work/inventory-pflev1su",
);
const work = await realpath(tmpdir());
await mkdir(work, { recursive: true });
const temp = await mkdtemp(path.join(work, "batch-mongo-test-"));
const listener = net.createServer();
await new Promise<void>((resolve, reject) => {
  listener.once("error", reject).listen(0, "127.0.0.1", resolve);
});
const port = (listener.address() as net.AddressInfo).port;
await new Promise<void>((resolve) => listener.close(() => resolve()));
const binary =
  process.env.PHYSICAL_IMPORT_MONGOD_PATH ??
  "C:/Program Files/MongoDB/Server/8.3/bin/mongod.exe";
const server = spawn(
  binary,
  [
    "--dbpath",
    temp,
    "--port",
    String(port),
    "--bind_ip",
    "127.0.0.1",
    "--quiet",
  ],
  {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  },
);
const serverExit = once(server, "exit");
let serverOutput = "";
const collect = (part: Buffer) => {
  serverOutput = (serverOutput + part).slice(-4000);
};
server.stdout?.on("data", collect);
server.stderr?.on("data", collect);
serverExit.catch(() => undefined);
const db = "test_physical_invitation_batch";
const client = new MongoClient(
  "mongodb://127.0.0.1:" + port + "/?directConnection=true",
  { serverSelectionTimeoutMS: 500 },
);

async function run(args: string[], expectedStatus = 0) {
  const child = spawn(
    process.execPath,
    [
      "node_modules/tsx/dist/cli.mjs",
      "scripts/import-physical-invitations.ts",
      inventory,
      "--apply-local",
      "--with-pricing",
      "--mongo-port",
      String(port),
      "--database",
      db,
      ...args,
    ],
    {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let output = "";
  child.stdout.on("data", (part) => {
    output += part;
  });
  child.stderr.on("data", (part) => {
    output += part;
  });
  const [code] = await once(child, "close");
  assert.equal(code, expectedStatus, output);
  const filterAt = args.indexOf("--collection");
  const selection = filterAt < 0 ? "all" : args[filterAt + 1];
  const file = path.join(
    inventory,
    "batch-import",
    db + "-" + port,
    selection + "-priced-report.json",
  );
  return JSON.parse(await readFile(file, "utf8"));
}

try {
  await Promise.race([
    once(server, "spawn"),
    serverExit.then(() => {
      throw new Error("Local MongoDB stopped on startup");
    }),
  ]);
  let startupError: unknown;
  let connected = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    const probe = new MongoClient(
      "mongodb://127.0.0.1:" + port + "/?directConnection=true",
      {
        serverSelectionTimeoutMS: 500,
      },
    );
    try {
      await probe.connect();
      connected = true;
      break;
    } catch (error) {
      startupError = error;
      await delay(200);
    } finally {
      await probe.close();
    }
  }
  assert.ok(
    connected,
    "Temporary MongoDB did not start: " + String(startupError) + serverOutput,
  );
  await client.connect();
  const products = client.db(db).collection(physicalCatalogCollection);
  const approved = {
    id: "eko-polen-40301",
    slug: "eko-polen-40301",
    collection: "eko-polen",
    code: "40301",
    status: "published",
    salePriceCents: 2592,
    cover: "/approved-cover.webp",
    gallery: ["/approved-cover.webp"],
    approvalVersion: 4,
  };
  await products.insertMany([
    { ...approved },
    {
      id: "conflict-fixture",
      slug: "sunnet-30501",
      collection: "sunnet",
      code: "00000",
    },
  ]);

  const partial = await run([], 1);
  assert.deepEqual(
    [partial.inserted, partial.existing, partial.failed],
    [454, 1, 1],
  );
  assert.equal(partial.failures[0].id, "sunnet-30501");
  assert.deepEqual(
    await products.findOne({ id: approved.id }, { projection: { _id: 0 } }),
    approved,
  );
  await products.updateOne(
    { id: "conflict-fixture" },
    { $set: { slug: "conflict-fixture" } },
  );
  const recovered = await run(["--retry-failed"]);
  assert.deepEqual(
    [recovered.inserted, recovered.failed, recovered.skipped],
    [1, 0, 455],
  );
  const resumed = await run(["--resume"]);
  assert.equal(resumed.skipped, 456);

  const filtered = await run(["--collection", "polen-sade"]);
  assert.deepEqual(
    [filtered.considered, filtered.existing, filtered.inserted],
    [123, 123, 0],
  );
  const draft = await products.findOne({
    collection: "eko-polen",
    code: "40302",
  });
  assert.equal(draft?.status, "draft");
  assert.equal(draft?.salePriceCents, 1395);
  assert.equal(draft?.saleVatIncluded, null);
  assert.equal(draft?.importSnapshot.pricing.verification, "source_matched");
  assert.equal(draft?.importSnapshot.pricing.listDate, "2026-06-05");
  assert.equal(draft?.supplierPackCents, undefined);
  const envelopeFree = await products.findOne({
    collection: "eko-polen",
    code: "40305",
  });
  assert.equal(envelopeFree?.envelopePrintSupported, false);
  assert.deepEqual(draft?.gallery, []);
  assert.ok(draft?.importSnapshot.gallerySha256.length > 1);
  assert.equal(await products.countDocuments({ status: "draft" }), 455);
  assert.deepEqual(
    await products.findOne({ id: approved.id }, { projection: { _id: 0 } }),
    approved,
  );
  assert.ok(
    (await products.indexes()).some(
      (index) => index.name === "physical_collection_code" && index.unique,
    ),
  );
  console.log(
    "Verified 456 records, unique index, no overwrite, isolated failure, retry, resume, and collection filter.",
  );
} finally {
  await client.close();
  if (server.exitCode === null && server.pid) server.kill();
  await serverExit.catch(() => undefined);
  const resolved = await realpath(temp);
  if (
    path.dirname(resolved) === (await realpath(work)) &&
    path.basename(resolved).startsWith("batch-mongo-test-")
  ) {
    await rm(resolved, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  }
}
