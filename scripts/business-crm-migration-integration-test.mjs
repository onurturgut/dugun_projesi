import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { MongoClient } from "mongodb";

const uri =
  process.env.BUSINESS_CRM_TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
const parsed = new URL(uri);
if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname))
  throw new Error("Migration integration testi yalnızca yerel MongoDB ile çalışır.");

const databaseName = `test_business_crm_migration_${Date.now()}`;
const client = new MongoClient(uri);
const migration = "business-crm-v1";

function runMigration(...args) {
  return execFileSync(
    process.execPath,
    ["scripts/migrate-business-crm.mjs", ...args],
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
  await database.collection("partners").insertOne({
    id: "studio-a",
    name: "Studio A",
    storefront: { slug: "studio-a" },
  });
  await database.collection("users").insertOne({
    id: "legacy-owner",
    role: "partner",
    partner_id: "studio-a",
    staff_role: "photographer",
    disabled: false,
  });
  await database.collection("business_leads").insertMany([
    {
      id: "lead-1",
      partner_id: "studio-a",
      idempotency_key: "request-1",
      status: "new",
      customer_phone: "+905000000001",
      created_at: "2026-11-16T00:00:00.000Z",
      updated_at: "2026-11-16T00:00:00.000Z",
    },
    {
      id: "lead-2",
      partner_id: "studio-a",
      idempotency_key: "request-2",
      status: "new",
      customer_phone: "+905000000002",
      created_at: "2026-11-16T00:00:00.000Z",
      updated_at: "2026-11-16T00:00:00.000Z",
    },
  ]);

  const dryRun = runMigration();
  assert.match(dryRun, /"mode": "dry-run"/);
  assert.match(dryRun, /"blocked": false/);

  await database.collection("migration_locks").insertOne({
    _id: migration,
    owner: "another-run",
    mode: "apply",
    expires_at: new Date(Date.now() + 60_000),
  });
  assert.throws(
    () => runMigration("--apply"),
    (error) =>
      error?.stderr?.includes("başka bir apply/rollback işlemi devam ediyor"),
  );
  await database.collection("migration_locks").deleteOne({ _id: migration });

  runMigration("--apply");
  runMigration("--apply");
  const migrated = await database.collection("users").findOne({
    id: "legacy-owner",
  });
  assert.equal(migrated.staff_role, "partner_owner");
  assert.equal(migrated.business_owner_role_migration.id, migration);
  assert.equal(
    await database.collection("business_crm_migration_backups").countDocuments({
      migration,
      kind: "staff_role",
      user_id: "legacy-owner",
    }),
    1,
  );

  await database.collection("users").updateOne(
    { id: "legacy-owner" },
    { $set: { staff_role: "partner_sales" } },
  );
  runMigration("--rollback");
  const protectedManualChange = await database.collection("users").findOne({
    id: "legacy-owner",
  });
  assert.equal(protectedManualChange.staff_role, "partner_sales");
  assert.equal(
    await database.collection("business_crm_migration_backups").countDocuments({
      migration,
      kind: "staff_role",
      user_id: "legacy-owner",
    }),
    1,
  );
  await database.collection("users").updateOne(
    { id: "legacy-owner" },
    { $set: { staff_role: "partner_owner" } },
  );
  runMigration("--rollback");
  runMigration("--rollback");
  const restored = await database.collection("users").findOne({
    id: "legacy-owner",
  });
  assert.equal(restored.staff_role, "photographer");
  assert.equal(restored.business_owner_role_migration, undefined);
  assert.equal(
    await database.collection("business_crm_migration_backups").countDocuments({
      migration,
    }),
    0,
  );
  assert.equal(
    await database.collection("business_leads").countDocuments({}),
    2,
  );
  assert.equal(
    await database.collection("migration_locks").countDocuments({ _id: migration }),
    0,
  );
  console.log(
    "PASS: business CRM migration dry-run, lock, idempotent apply, guarded rollback and retry.",
  );
} finally {
  if (databaseName.startsWith("test_business_crm_migration_"))
    await client.db(databaseName).dropDatabase().catch(() => undefined);
  await client.close();
}
