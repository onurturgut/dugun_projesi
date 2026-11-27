import "./configure-dns.mjs";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { inspectIndexDefinition } from "./business-crm-migration-lib.mjs";
import {
  INTEGRATION_INDEXES,
  INTEGRATION_MIGRATION,
} from "./integration-migration-lib.mjs";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI gerekli.");
const apply = process.argv.includes("--apply");
const rollback = process.argv.includes("--rollback");
if (apply && rollback)
  throw new Error("--apply ve --rollback aynı anda kullanılamaz.");
const mode = rollback ? "rollback" : apply ? "apply" : "dry-run";
const client = new MongoClient(uri, { appName: "shineqr-integration-migration" });
const backupCollection = "integration_migration_backups";
const lockOwner = randomUUID();
let lockDatabase = null;

async function acquireLock(database) {
  if (mode === "dry-run") return;
  const now = new Date();
  try {
    const lock = await database.collection("migration_locks").findOneAndUpdate(
      {
        _id: INTEGRATION_MIGRATION,
        $or: [
          { expires_at: { $lte: now } },
          { owner: lockOwner },
          { expires_at: { $exists: false } },
        ],
      },
      {
        $set: {
          owner: lockOwner,
          mode,
          acquired_at: now,
          expires_at: new Date(now.getTime() + 15 * 60 * 1000),
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    if (lock?.owner !== lockOwner) throw new Error("migration_lock_unavailable");
    lockDatabase = database;
  } catch (error) {
    if (error?.code === 11000 || error?.message === "migration_lock_unavailable")
      throw new Error(
        `${INTEGRATION_MIGRATION} için başka bir migration çalışıyor.`,
      );
    throw error;
  }
}

async function indexState(database) {
  const rows = [];
  for (const definition of INTEGRATION_INDEXES) {
    const existing = await database
      .collection(definition.collection)
      .indexes()
      .catch(() => []);
    rows.push(inspectIndexDefinition(definition, existing));
  }
  return rows;
}

try {
  await client.connect();
  const database = client.db(process.env.MONGODB_DB || "wedding_memories");
  await acquireLock(database);
  const before = await indexState(database);
  const conflicts = before.filter((item) => item.status === "conflict");

  if (mode === "dry-run") {
    console.log(
      JSON.stringify(
        {
          migration: INTEGRATION_MIGRATION,
          mode,
          blocked: conflicts.length > 0,
          indexes: before,
        },
        null,
        2,
      ),
    );
    if (conflicts.length) process.exitCode = 2;
  } else if (rollback) {
    const backups = await database
      .collection(backupCollection)
      .find({ migration: INTEGRATION_MIGRATION, kind: "created_index" })
      .toArray();
    const unresolved = [];
    let removed = 0;
    for (const backup of backups) {
      const definition = INTEGRATION_INDEXES.find(
        (item) =>
          item.collection === backup.collection &&
          item.options.name === backup.name,
      );
      if (!definition) {
        unresolved.push({
          collection: backup.collection,
          name: backup.name,
          reason: "definition_missing",
        });
        continue;
      }
      const state = (
        await indexState(database)
      ).find(
        (item) =>
          item.collection === backup.collection && item.name === backup.name,
      );
      if (state?.status === "conflict") {
        unresolved.push({
          collection: backup.collection,
          name: backup.name,
          reason: "index_changed_after_migration",
        });
        continue;
      }
      if (state?.status === "matching") {
        await database.collection(backup.collection).dropIndex(backup.name);
        removed += 1;
      }
      await database.collection(backupCollection).deleteOne({ _id: backup._id });
    }
    console.log(
      JSON.stringify({
        migration: INTEGRATION_MIGRATION,
        mode,
        removed_indexes: removed,
        unresolved,
      }),
    );
    if (unresolved.length) process.exitCode = 2;
  } else {
    if (conflicts.length)
      throw new Error(
        "Entegrasyon index sözleşmesi çakışıyor; apply durduruldu.",
      );
    await database.collection(backupCollection).createIndex(
      { migration: 1, collection: 1, name: 1 },
      { name: "integration_migration_index_uq", unique: true },
    );
    let created = 0;
    for (const definition of INTEGRATION_INDEXES) {
      const state = before.find(
        (item) =>
          item.collection === definition.collection &&
          item.name === definition.options.name,
      );
      if (state?.status === "matching") continue;
      await database
        .collection(definition.collection)
        .createIndex(definition.keys, definition.options);
      await database.collection(backupCollection).updateOne(
        {
          migration: INTEGRATION_MIGRATION,
          collection: definition.collection,
          name: definition.options.name,
        },
        {
          $setOnInsert: {
            migration: INTEGRATION_MIGRATION,
            kind: "created_index",
            collection: definition.collection,
            name: definition.options.name,
            created_at: new Date().toISOString(),
          },
        },
        { upsert: true },
      );
      created += 1;
    }
    console.log(
      JSON.stringify({
        migration: INTEGRATION_MIGRATION,
        mode,
        created_indexes: created,
        retained_indexes: INTEGRATION_INDEXES.length - created,
      }),
    );
  }
} finally {
  if (lockDatabase)
    await lockDatabase
      .collection("migration_locks")
      .deleteOne({ _id: INTEGRATION_MIGRATION, owner: lockOwner })
      .catch(() => undefined);
  await client.close();
}
