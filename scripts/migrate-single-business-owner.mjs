import "./configure-dns.mjs";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

const MIGRATION = "single-business-owner-v1";
const BACKUPS = "single_business_owner_migration_backups";
const TARGET_TYPES = ["photography", "venue", "bridal", "planner"];
const apply = process.argv.includes("--apply");
const rollback = process.argv.includes("--rollback");
if (apply && rollback) throw new Error("--apply ve --rollback birlikte kullanılamaz.");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI gerekli.");
if (process.env.NODE_ENV === "production" && apply && process.env.ALLOW_BUSINESS_OWNER_MIGRATION !== "true")
  throw new Error("Üretim apply işlemi için ALLOW_BUSINESS_OWNER_MIGRATION=true gerekli.");

const client = new MongoClient(process.env.MONGODB_URI);
const mode = rollback ? "rollback" : apply ? "apply" : "dry-run";
const lockOwner = randomUUID();

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "wedding_memories");
  if (mode !== "dry-run") {
    const now = new Date();
    const lock = await db.collection("migration_locks").findOneAndUpdate(
      { _id: MIGRATION, $or: [{ expires_at: { $lte: now } }, { owner: lockOwner }] },
      { $set: { owner: lockOwner, mode, acquired_at: now, expires_at: new Date(now.getTime() + 900_000) } },
      { upsert: true, returnDocument: "after" },
    );
    if (lock?.owner !== lockOwner) throw new Error("Migration kilidi alınamadı.");
  }

  if (rollback) {
    const backups = await db.collection(BACKUPS).find({ migration: MIGRATION }).sort({ created_at: -1 }).toArray();
    for (const backup of backups) {
      if (backup.kind === "user")
        await db.collection("users").updateOne({ id: backup.user.id }, { $set: backup.user });
      if (backup.kind === "participant")
        await db.collection("organization_participants").replaceOne({ _id: backup.row._id }, backup.row, { upsert: true });
      if (backup.kind === "photographer_sale")
        await db.collection("photographer_sales").replaceOne({ _id: backup.row._id }, backup.row, { upsert: true });
    }
    await db.collection("users").dropIndex("users_partner_active_owner_uq").catch((error) => {
      if (error?.codeName !== "IndexNotFound") throw error;
    });
    await db.collection(BACKUPS).deleteMany({ migration: MIGRATION });
    console.log(JSON.stringify({ migration: MIGRATION, mode, restored: backups.length }, null, 2));
  } else {
    const partners = await db.collection("partners").find({
      active: { $ne: false },
      business_types: { $in: TARGET_TYPES },
    }, { projection: { _id: 0, id: 1, name: 1, business_types: 1 } }).toArray();
    const plan = [];
    const blocked = [];
    for (const partner of partners) {
      const accounts = await db.collection("users").find({ role: "partner", partner_id: partner.id }).toArray();
      const active = accounts.filter((account) => account.disabled !== true);
      const owners = active.filter((account) => account.staff_role === "partner_owner");
      if (owners.length > 1 || (!owners.length && active.length !== 1)) {
        blocked.push({ partner_id: partner.id, name: partner.name, active_accounts: active.length, active_owners: owners.length });
        continue;
      }
      const owner = owners[0] || active[0];
      if (!owner) {
        blocked.push({ partner_id: partner.id, name: partner.name, reason: "active_owner_missing" });
        continue;
      }
      plan.push({ partner, owner, promote: owner.staff_role !== "partner_owner", archive: active.filter((account) => account.id !== owner.id) });
    }
    console.log(JSON.stringify({ migration: MIGRATION, mode, partners: partners.length, plan: plan.map((item) => ({ partner_id: item.partner.id, owner_id: item.owner.id, promote: item.promote, archive_ids: item.archive.map((account) => account.id) })), blocked }, null, 2));
    if (apply) {
      if (blocked.length) throw new Error("Belirsiz işletmeler var; apply öncesi dry-run raporunu çözün.");
      const now = new Date().toISOString();
      for (const item of plan) {
        const touched = [item.owner, ...item.archive];
        for (const account of touched)
          await db.collection(BACKUPS).updateOne(
            { migration: MIGRATION, kind: "user", "user.id": account.id },
            { $setOnInsert: { migration: MIGRATION, kind: "user", user: account, created_at: now } },
            { upsert: true },
          );
        if (item.promote)
          await db.collection("users").updateOne({ id: item.owner.id, partner_id: item.partner.id }, { $set: { staff_role: "partner_owner", updated_at: now } });
        for (const account of item.archive) {
          if (item.partner.business_types.includes("photography")) {
            const participants = await db.collection("organization_participants").find({ account_id: account.id, partner_id: item.partner.id }).toArray();
            for (const row of participants) {
              await db.collection(BACKUPS).updateOne(
                { migration: MIGRATION, kind: "participant", row_id: String(row._id) },
                { $setOnInsert: { migration: MIGRATION, kind: "participant", row_id: String(row._id), row, created_at: now } },
                { upsert: true },
              );
              const ownerRow = await db.collection("organization_participants").findOne({ wedding_id: row.wedding_id, account_id: item.owner.id });
              if (ownerRow) await db.collection("organization_participants").updateOne({ _id: row._id }, { $set: { active: false, archived_at: now, archived_reason: MIGRATION } });
              else await db.collection("organization_participants").updateOne({ _id: row._id }, { $set: { account_id: item.owner.id } });
              await db.collection("users").updateOne({ id: item.owner.id }, { $addToSet: { assigned_event_ids: row.wedding_id } });
            }
            const sales = await db.collection("photographer_sales").find({ photographer_account_id: account.id, photographer_partner_id: item.partner.id }).toArray();
            for (const row of sales) {
              await db.collection(BACKUPS).updateOne(
                { migration: MIGRATION, kind: "photographer_sale", row_id: String(row._id) },
                { $setOnInsert: { migration: MIGRATION, kind: "photographer_sale", row_id: String(row._id), row, created_at: now } },
                { upsert: true },
              );
              await db.collection("photographer_sales").updateOne({ _id: row._id }, { $set: { photographer_account_id: item.owner.id } });
            }
          }
          await db.collection("users").updateOne(
            { id: account.id, partner_id: item.partner.id },
            { $set: { disabled: true, archived_at: now, archived_reason: MIGRATION } },
          );
          await db.collection("sessions").deleteMany({ userId: account.id });
        }
      }
      await db.collection("users").createIndex(
        { partner_id: 1, staff_role: 1 },
        { name: "users_partner_active_owner_uq", unique: true, partialFilterExpression: { role: "partner", staff_role: "partner_owner", disabled: false } },
      );
      console.log(JSON.stringify({ migration: MIGRATION, mode: "apply-result", migrated_partners: plan.length, archived_accounts: plan.reduce((sum, item) => sum + item.archive.length, 0) }, null, 2));
    }
  }
} finally {
  if (mode !== "dry-run") {
    const db = client.db(process.env.MONGODB_DB || "wedding_memories");
    await db.collection("migration_locks").deleteOne({ _id: MIGRATION, owner: lockOwner }).catch(() => undefined);
  }
  await client.close();
}
