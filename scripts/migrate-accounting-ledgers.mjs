import "./configure-dns.mjs";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

const MIGRATION = "accounting-ledgers-v2";
const BACKUPS = "accounting_migration_backups";
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI gerekli.");
const apply = process.argv.includes("--apply");
const rollback = process.argv.includes("--rollback");
if (apply && rollback)
  throw new Error("--apply ve --rollback aynı anda kullanılamaz.");
const mode = rollback ? "rollback" : apply ? "apply" : "dry-run";
const client = new MongoClient(uri, { appName: "shineqr-accounting-migration" });
const lockOwner = randomUUID();
let lockDatabase = null;

const indexes = [
  ["payments", { id: 1 }, { name: "id_1", unique: true }],
  ["payments", { idempotency_key: 1 }, { name: "idempotency_key_1", unique: true }],
  ["payments", { reference: 1 }, { name: "reference_1", unique: true }],
  ["payments", { sale_id: 1, status: 1, paid_at: -1 }, { name: "sale_id_1_status_1_paid_at_-1" }],
  ["payments", { bank_transaction_id: 1 }, { name: "payments_bank_transaction_uq", unique: true, partialFilterExpression: { bank_transaction_id: { $type: "string" } } }],
  ["accounting_documents", { id: 1 }, { name: "id_1", unique: true }],
  ["accounting_documents", { sale_id: 1, type: 1 }, { name: "sale_id_1_type_1", unique: true }],
  ["bank_transactions", { id: 1 }, { name: "id_1", unique: true }],
  ["bank_transactions", { reference: 1, amount_cents: 1, occurred_at: 1 }, { name: "reference_1_amount_cents_1_occurred_at_1", unique: true }],
  ["bank_transactions", { status: 1, occurred_at: -1 }, { name: "status_1_occurred_at_-1" }],
];

async function acquireLock(database) {
  if (mode === "dry-run") return;
  const now = new Date();
  try {
    const lock = await database.collection("migration_locks").findOneAndUpdate(
      { _id: MIGRATION, $or: [{ expires_at: { $lte: now } }, { owner: lockOwner }, { expires_at: { $exists: false } }] },
      { $set: { owner: lockOwner, mode, acquired_at: now, expires_at: new Date(now.getTime() + 15 * 60 * 1000) } },
      { upsert: true, returnDocument: "after" },
    );
    if (lock?.owner !== lockOwner) throw new Error("migration_lock_unavailable");
    lockDatabase = database;
  } catch (error) {
    if (error?.code === 11000 || error?.message === "migration_lock_unavailable")
      throw new Error(`${MIGRATION} için başka bir migration çalışıyor.`);
    throw error;
  }
}

function identityKey(wedding) {
  return `${wedding.partner_id}:${String(wedding.customer_email || wedding.owner_id || wedding.id).trim().toLowerCase()}`;
}

async function duplicateGroups(database, collection, key, match = null) {
  return database.collection(collection).aggregate([
    { $match: match || Object.fromEntries(Object.keys(key).map((field) => [field, { $exists: true }])) },
    { $group: { _id: key, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 25 },
  ]).toArray();
}

async function preflight(database) {
  const checks = [
    ["payments", { id: "$id" }],
    ["payments", { idempotency_key: "$idempotency_key" }],
    ["payments", { reference: "$reference" }],
    [
      "payments",
      { bank_transaction_id: "$bank_transaction_id" },
      { bank_transaction_id: { $type: "string" } },
    ],
    ["accounting_documents", { id: "$id" }],
    ["accounting_documents", { sale_id: "$sale_id", type: "$type" }],
    ["bank_transactions", { id: "$id" }],
    ["bank_transactions", { reference: "$reference", amount_cents: "$amount_cents", occurred_at: "$occurred_at" }],
  ];
  const duplicates = [];
  for (const [collection, key, match] of checks) {
    const groups = await duplicateGroups(database, collection, key, match);
    if (groups.length) duplicates.push({ collection, key, groups });
  }
  return duplicates;
}

try {
  await client.connect();
  const database = client.db(process.env.MONGODB_DB || "wedding_memories");
  await acquireLock(database);
  const duplicates = await preflight(database);
  const missingWeddings = await database.collection("weddings").countDocuments({ customer_account_id: { $exists: false } });

  if (mode === "dry-run") {
    console.log(JSON.stringify({ migration: MIGRATION, mode, blocked: duplicates.length > 0, missing_customer_accounts: missingWeddings, duplicate_groups: duplicates }, null, 2));
    if (duplicates.length) process.exitCode = 2;
  } else if (rollback) {
    const backups = await database.collection(BACKUPS).find({ migration: MIGRATION }).toArray();
    let restoredWeddings = 0;
    const unresolved = [];
    for (const backup of backups) {
      const current = await database.collection("weddings").findOne({ id: backup.wedding_id });
      if (!current) {
        await database.collection(BACKUPS).deleteOne({ _id: backup._id });
        continue;
      }
      if (current.customer_account_id !== backup.customer_account_id || current.accounting_customer_migration?.id !== MIGRATION) {
        unresolved.push({ wedding_id: backup.wedding_id, reason: "customer_account_changed_after_migration" });
        continue;
      }
      const weddingResult = await database.collection("weddings").updateOne(
        { id: backup.wedding_id, customer_account_id: backup.customer_account_id, "accounting_customer_migration.id": MIGRATION },
        { $unset: { customer_account_id: "", accounting_customer_migration: "" } },
      );
      if (!weddingResult.modifiedCount) {
        unresolved.push({ wedding_id: backup.wedding_id, reason: "concurrent_change" });
        continue;
      }
      await database.collection("sales").updateMany(
        { wedding_id: backup.wedding_id, customer_account_id: backup.customer_account_id, "accounting_customer_migration.id": MIGRATION },
        { $unset: { customer_account_id: "", accounting_customer_migration: "" } },
      );
      await database.collection(BACKUPS).deleteOne({ _id: backup._id });
      restoredWeddings += 1;
    }
    console.log(JSON.stringify({ migration: MIGRATION, mode, restored_weddings: restoredWeddings, unresolved, indexes_retained_for_backward_compatibility: true }));
    if (unresolved.length) process.exitCode = 2;
  } else {
    if (duplicates.length)
      throw new Error("Muhasebe migration'ı duplicate kayıtlar çözülmeden uygulanamaz.");
    const weddings = await database.collection("weddings").find({}, { projection: { id: 1, partner_id: 1, owner_id: 1, customer_email: 1, customer_account_id: 1 } }).toArray();
    const identities = new Map();
    for (const wedding of weddings)
      if (wedding.customer_account_id)
        identities.set(identityKey(wedding), wedding.customer_account_id);
    let changed = 0;
    for (const wedding of weddings) {
      if (wedding.customer_account_id) continue;
      const key = identityKey(wedding);
      const customerAccountId = identities.get(key) || randomUUID();
      identities.set(key, customerAccountId);
      const now = new Date().toISOString();
      await database.collection(BACKUPS).updateOne(
        { migration: MIGRATION, wedding_id: wedding.id },
        { $setOnInsert: { migration: MIGRATION, wedding_id: wedding.id, customer_account_id: customerAccountId, created_at: now } },
        { upsert: true },
      );
      const result = await database.collection("weddings").updateOne(
        { id: wedding.id, customer_account_id: { $exists: false } },
        { $set: { customer_account_id: customerAccountId, accounting_customer_migration: { id: MIGRATION, applied_at: now } } },
      );
      if (!result.modifiedCount) continue;
      changed += 1;
      await database.collection("sales").updateMany(
        { wedding_id: wedding.id, customer_account_id: { $exists: false } },
        { $set: { customer_account_id: customerAccountId, accounting_customer_migration: { id: MIGRATION, applied_at: now } } },
      );
    }
    await database.collection(BACKUPS).createIndex({ migration: 1, wedding_id: 1 }, { name: "accounting_migration_wedding_uq", unique: true });
    for (const [collection, keys, options] of indexes)
      await database.collection(collection).createIndex(keys, options);
    console.log(JSON.stringify({ migration: MIGRATION, mode, assigned_customer_accounts: changed, distinct_accounts: identities.size }));
  }
} finally {
  if (lockDatabase)
    await lockDatabase.collection("migration_locks").deleteOne({ _id: MIGRATION, owner: lockOwner }).catch(() => undefined);
  await client.close();
}
