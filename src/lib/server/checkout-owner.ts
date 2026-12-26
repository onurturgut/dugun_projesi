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
    .findOne(
      {
        id: userId,
        disabled: { $ne: true },
        role: { $in: ["customer", "owner"] },
      },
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
