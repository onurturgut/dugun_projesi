import type { ClientSession, Db } from "mongodb";
import type { Account, Partner, Wedding } from "../models";
import { HttpError } from "./access";

export async function checkoutOwner(
  database: Db,
  session: ClientSession,
  userId: string,
) {
  const owner = await database
    .collection<Account>("users")
    .findOneAndUpdate(
      {
        id: userId,
        disabled: { $ne: true },
        role: { $in: ["customer", "owner"] },
      },
      // Serialize purchases for the same owner, including simultaneous first payments.
      { $inc: { checkout_revision: 1 } },
      {
        session,
        projection: {
          id: 1,
          role: 1,
          partner_id: 1,
          owner_event_id: 1,
          disabled: 1,
        },
      },
    );
  if (!owner)
    throw new HttpError(409, "Siparişin müşteri hesabı kullanılamıyor.");
  const partner = await database
    .collection<Partner>("partners")
    .findOne(
      { id: owner.partner_id || "platform", active: true },
      { session, projection: { _id: 1 } },
    );
  if (!partner)
    throw new HttpError(
      409,
      "Müşteri hesabının bağlı olduğu işletme etkin değil.",
    );
  return owner;
}

export async function checkoutOrganization(
  database: Db,
  session: ClientSession,
  owner: Account,
  eventDate: string,
  deferAmbiguous = false,
) {
  const events = await database.collection<Wedding>("weddings").find({
    owner_id: owner.id,
    partner_id: owner.partner_id || "platform",
    customer_account_id: owner.id,
    archived_at: null,
    purged_at: null,
    $and: [{ $or: [{ expires_at: null }, { expires_at: { $gt: new Date().toISOString() } }] }],
    lifecycle_status: { $nin: ["archived", "completed"] },
    $or: [
      { "digital_memory.order_id": { $exists: true } },
      { "digital_invitation_access.reason": /^checkout_invitation:/ },
      { physical_invitation_order_ids: { $exists: true } },
    ],
  }, { session, projection: {
    id: 1, wedding_date: 1, digital_memory: 1, digital_invitation: 1,
    digital_invitation_access: 1, package_snapshot: 1,
  } }).toArray();
  if (events.length < 2) return events[0] ?? null;
  const matches = events.filter(event => event.wedding_date === eventDate);
  if (matches.length === 1) return matches[0];
  if (deferAmbiguous) return undefined;
  throw new HttpError(409, "Birden fazla organizasyon var. Etkinlik tarihini kontrol edin.");
}

export async function bindCheckoutOwner(
  database: Db,
  session: ClientSession,
  owner: Account,
  wedding: Pick<Wedding, "id" | "owner_id" | "partner_id">,
) {
  if (
    wedding.owner_id !== owner.id ||
    wedding.partner_id !== (owner.partner_id || "platform")
  )
    throw new HttpError(409, "Organizasyonun sahiplik bilgileri uyuşmuyor.");
  if (owner.role === "owner" && owner.partner_id && owner.owner_event_id)
    return;
  const updated = await database.collection<Account>("users").updateOne(
    {
      id: owner.id,
      role: owner.role,
      disabled: { $ne: true },
      partner_id: owner.partner_id ?? null,
    },
    {
      $set: {
        partner_id: wedding.partner_id,
        owner_event_id:
          owner.role === "owner" && owner.owner_event_id
            ? owner.owner_event_id
            : wedding.id,
        ...(owner.role === "customer"
          ? { role: "owner", staff_role: "organization_owner" }
          : {}),
      },
    },
    { session },
  );
  if (!updated.matchedCount)
    throw new HttpError(409, "Müşteri hesabı değiştirildi.");
}
