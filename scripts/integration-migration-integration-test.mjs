import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { MongoClient } from "mongodb";
import {
  INTEGRATION_INDEXES,
  INTEGRATION_MIGRATION,
} from "./integration-migration-lib.mjs";

const uri =
  process.env.INTEGRATION_MIGRATION_TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27017";
const parsed = new URL(uri);
if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname))
  throw new Error("Entegrasyon migration testi yalnızca yerel MongoDB ile çalışır.");
const databaseName = `test_integration_migration_${Date.now()}`;
const client = new MongoClient(uri);

function runMigration(...args) {
  return execFileSync(
    process.execPath,
    ["scripts/migrate-integration-runtime.mjs", ...args],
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
  const retained = INTEGRATION_INDEXES[0];
  await database
    .collection(retained.collection)
    .createIndex(retained.keys, retained.options);
  const dryRun = runMigration();
  assert.match(dryRun, /"mode": "dry-run"/);
  assert.match(dryRun, /"blocked": false/);

  await database.collection("migration_locks").insertOne({
    _id: INTEGRATION_MIGRATION,
    owner: "another-run",
    expires_at: new Date(Date.now() + 60_000),
  });
  assert.throws(
    () => runMigration("--apply"),
    (error) => error?.stderr?.includes("başka bir migration çalışıyor"),
  );
  await database
    .collection("migration_locks")
    .deleteOne({ _id: INTEGRATION_MIGRATION });

  runMigration("--apply");
  runMigration("--apply");
  assert.equal(
    await database.collection("integration_migration_backups").countDocuments({
      migration: INTEGRATION_MIGRATION,
      kind: "created_index",
    }),
    INTEGRATION_INDEXES.length - 1,
  );
  runMigration("--rollback");
  assert.ok(
    (await database.collection(retained.collection).indexes()).some(
      (index) => index.name === retained.options.name,
    ),
  );
  assert.equal(
    await database.collection("integration_migration_backups").countDocuments({
      migration: INTEGRATION_MIGRATION,
    }),
    0,
  );

  const conflict = INTEGRATION_INDEXES[1];
  await database
    .collection(conflict.collection)
    .createIndex({ wrong_field: 1 }, { name: conflict.options.name });
  assert.throws(
    () => runMigration(),
    (error) =>
      error?.status === 2 && error?.stdout?.includes('"blocked": true'),
  );
  assert.throws(
    () => runMigration("--apply"),
    (error) => error?.stderr?.includes("index sözleşmesi çakışıyor"),
  );
  console.log(
    "PASS: integration migration is locked, conflict-aware, idempotent and ownership-safe on rollback.",
  );
} finally {
  if (databaseName.startsWith("test_integration_migration_"))
    await client.db(databaseName).dropDatabase().catch(() => undefined);
  await client.close();
}
