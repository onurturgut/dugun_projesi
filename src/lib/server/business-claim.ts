import "server-only";
import { randomBytes } from "node:crypto";
import type { ClientSession, Db } from "mongodb";
import { z } from "zod";
import type { Partner } from "@/lib/models";
import { HttpError } from "./access";
import { hash } from "./auth";
import { mongoClient } from "./db";

export const claimCode = z.string().regex(/^[a-f0-9]{64}$/);
export const claimAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("issue") }).strict(),
  z.object({ action: z.enum(["approve", "reject"]), account_id: z.string().uuid() }).strict(),
]);

function availableInvitation(code: string) {
  return {
    active: false,
    "temporary.invite_hash": hash(code),
    "temporary.expires_at": { $gt: new Date().toISOString() },
    "temporary.pending": { $exists: false },
  };
}

export async function previewClaim(database: Db, code: string) {
  const partner = await database.collection<Partner>("partners").findOne(
    availableInvitation(code),
    { projection: { name: 1, address: 1, business_types: 1, "storefront.service_cities": 1 } },
  );
  if (!partner) throw new HttpError(404, "Bağlantı geçersiz, kullanılmış veya süresi dolmuş.");
  return {
    name: partner.name,
    address: partner.address,
    city: partner.storefront?.service_cities.join(", "),
    business_types: partner.business_types,
  };
}

export async function reserveClaim(
  database: Db,
  session: ClientSession,
  code: string,
  applicant: { account_id: string; display_name: string; email: string },
) {
  const partner = await database.collection<Partner>("partners").findOneAndUpdate(
    availableInvitation(code),
    { $set: { temporary: { pending: { ...applicant, requested_at: new Date().toISOString() } } } },
    { session, projection: { id: 1 } },
  );
  if (!partner) throw new HttpError(409, "Bağlantı geçersiz, kullanılmış veya süresi dolmuş.");
  return partner.id;
}

export async function manageClaim(database: Db, id: string, input: z.infer<typeof claimAction>) {
  const partners = database.collection<Partner>("partners");
  const filter = { id, active: false, temporary: { $exists: true } };
  if (input.action === "issue") {
    const code = randomBytes(32).toString("hex");
    const expires_at = new Date(Date.now() + 7 * 86400000).toISOString();
    const result = await partners.updateOne(
      { ...filter, "temporary.pending": { $exists: false } },
      { $set: { temporary: { invite_hash: hash(code), expires_at } } },
    );
    if (!result.matchedCount) throw new HttpError(409, "İşletme bağlantı oluşturmaya uygun değil.");
    return { code, expires_at };
  }

  const users = database.collection("users");
  const account = {
    id: input.account_id, pending_partner_id: id, role: "partner", disabled: true, partner_id: null,
  };
  const approve = input.action === "approve";
  const session = (await mongoClient()).startSession();
  try {
    await session.withTransaction(async () => {
      const result = await partners.updateOne(
        { ...filter, "temporary.pending.account_id": input.account_id },
        approve ? { $set: { active: true }, $unset: { temporary: "" } } : { $set: { temporary: {} } },
        { session },
      );
      if (!result.matchedCount) throw new HttpError(409, "Bu bağlantı talebi artık geçerli değil.");
      if (approve) {
        const owner = await users.findOne({ partner_id: id, role: "partner", disabled: { $ne: true } }, { session });
        if (owner) throw new HttpError(409, "İşletmeye bağlı etkin bir hesap var.");
        const updated = await users.updateOne(account, {
          $set: { partner_id: id, staff_role: "partner_owner", disabled: false },
          $unset: { pending_partner_id: "" },
        }, { session });
        if (!updated.matchedCount) throw new HttpError(409, "Bekleyen hesap bulunamadı.");
      } else {
        // Only the never-activated registration reserved by this invitation can be removed.
        const removed = await users.deleteOne(account, { session });
        if (!removed.deletedCount) throw new HttpError(409, "Bekleyen hesap bulunamadı.");
      }
    });
  } finally {
    await session.endSession();
  }
  return { ok: true };
}
