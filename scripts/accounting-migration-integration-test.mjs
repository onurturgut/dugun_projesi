import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { MongoClient } from "mongodb";

const uri =
  process.env.ACCOUNTING_MIGRATION_TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27017";
const parsed = new URL(uri);
if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname))
  throw new Error("Muhasebe migration testi yalnızca yerel MongoDB ile çalışır.");
const databaseName = `test_accounting_migration_${Date.now()}`;
const client = new MongoClient(uri);
const migration = "accounting-ledgers-v2";

function runMigration(...args) {
  return execFileSync(
    process.execPath,
    ["scripts/migrate-accounting-ledgers.mjs", ...args],
    {
      cwd: process.cwd(),
      env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: databaseName },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
}

try {
  await client.connect();
  const database = client.db(databaseName);
  await database.collection("weddings").insertMany([
    {
      id: "wedding-a",
      partner_id: "partner-a",
      customer_email: "customer@example.com",
    },
    {
      id: "wedding-b",
      partner_id: "partner-a",
      customer_email: "CUSTOMER@example.com",
    },
    {
      id: "wedding-existing",
      partner_id: "partner-b",
      customer_email: "existing@example.com",
      customer_account_id: "existing-account",
    },
  ]);
  await database.collection("sales").insertMany([
    { id: "sale-a", wedding_id: "wedding-a" },
    { id: "sale-b", wedding_id: "wedding-b" },
  ]);

  const dryRun = runMigration();
  assert.match(dryRun, /"mode": "dry-run"/);
  assert.match(dryRun, /"blocked": false/);
  assert.match(dryRun, /"missing_customer_accounts": 2/);

  await database.collection("migration_locks").insertOne({
    _id: migration,
    owner: "another-run",
    expires_at: new Date(Date.now() + 60_000),
  });
  assert.throws(
    () => runMigration("--apply"),
    (error) => error?.stderr?.includes("başka bir migration çalışıyor"),
  );
  await database.collection("migration_locks").deleteOne({ _id: migration });

  runMigration("--apply");
  runMigration("--apply");
  const [weddingA, weddingB, existing] = await Promise.all([
    database.collection("weddings").findOne({ id: "wedding-a" }),
    database.collection("weddings").findOne({ id: "wedding-b" }),
    database.collection("weddings").findOne({ id: "wedding-existing" }),
  ]);
  assert.equal(weddingA.customer_account_id, weddingB.customer_account_id);
  assert.equal(existing.customer_account_id, "existing-account");
  assert.equal(weddingA.accounting_customer_migration.id, migration);
  assert.equal(
    (await database.collection("sales").findOne({ id: "sale-a" }))
      .customer_account_id,
    weddingA.customer_account_id,
  );
  assert.equal(
    await database.collection("accounting_migration_backups").countDocuments({
      migration,
    }),
    2,
  );

  await database.collection("weddings").updateOne(
    { id: "wedding-a" },
    { $set: { customer_account_id: "manually-changed-account" } },
  );
  assert.throws(() => runMigration("--rollback"));
  assert.equal(
    (await database.collection("weddings").findOne({ id: "wedding-a" }))
      .customer_account_id,
    "manually-changed-account",
  );
  assert.equal(
    (await database.collection("weddings").findOne({ id: "wedding-b" }))
      .customer_account_id,
    undefined,
  );
  await database.collection("weddings").updateOne(
    { id: "wedding-a" },
    { $set: { customer_account_id: weddingA.customer_account_id } },
  );
  runMigration("--rollback");
  assert.equal(
    (await database.collection("weddings").findOne({ id: "wedding-a" }))
      .customer_account_id,
    undefined,
  );
  assert.equal(
    (await database.collection("weddings").findOne({ id: "wedding-existing" }))
      .customer_account_id,
    "existing-account",
  );
  assert.ok(
    (await database.collection("payments").indexes()).some(
      (index) => index.name === "payments_bank_transaction_uq",
    ),
  );
  assert.equal(
    await database.collection("accounting_migration_backups").countDocuments({
      migration,
    }),
    0,
  );
  await database.collection("payments").dropIndex("reference_1");
  await database.collection("payments").insertMany([
    {
      id: "duplicate-a",
      idempotency_key: "duplicate-key-a",
      reference: "same-reference",
    },
    {
      id: "duplicate-b",
      idempotency_key: "duplicate-key-b",
      reference: "same-reference",
    },
  ]);
  assert.throws(
    () => runMigration(),
    (error) =>
      error?.status === 2 && error?.stdout?.includes('"blocked": true'),
  );
  assert.throws(
    () => runMigration("--apply"),
    (error) => error?.stderr?.includes("duplicate kayıtlar"),
  );
  console.log(
    "PASS: accounting migration is locked, duplicate-safe, idempotent and preserves concurrent changes and indexes on rollback.",
  );
} finally {
  if (databaseName.startsWith("test_accounting_migration_"))
    await client.db(databaseName).dropDatabase().catch(() => undefined);
  await client.close();
}
