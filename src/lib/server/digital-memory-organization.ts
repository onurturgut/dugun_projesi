import type { ClientSession, Db } from "mongodb";
import { randomUUID } from "node:crypto";
import type { CheckoutOrder, Wedding } from "../models";
import { digitalMemoryWedding } from "../digital-memory-organization";
import { HttpError } from "./access";
import { bindCheckoutOwner, checkoutOwner } from "./checkout-owner";

export async function ensureDigitalMemoryOrganization(
  database: Db,
  session: ClientSession,
  order: CheckoutOrder,
  now: string,
) {
  if (order.digital_memory_organization_id)
    return { id: order.digital_memory_organization_id, created: false };

  const owner = await checkoutOwner(database, session, order.user_id);
  const weddings = database.collection<Wedding>("weddings");
  let wedding: Wedding;
  try {
    wedding = digitalMemoryWedding(order, owner, now);
  } catch (error) {
    throw new HttpError(
      409,
      error instanceof Error ? error.message : "Organizasyon oluşturulamadı.",
    );
  }
  const existing = await weddings.findOne(
    { "digital_memory.order_id": order.id },
    { session, projection: { id: 1, owner_id: 1, partner_id: 1 } },
  );
  if (existing) {
    if (
      existing.owner_id !== owner.id ||
      existing.partner_id !== wedding.partner_id
    )
      throw new HttpError(
        409,
        "Sipariş başka bir hesaba bağlı. Organizasyon sahipliğini kontrol edin.",
      );
    wedding.id = existing.id;
  } else {
    const collision = await weddings.findOne(
      { $or: [{ id: wedding.id }, { slug: wedding.slug }] },
      { session, projection: { id: 1, slug: 1 } },
    );
    if (collision) {
      wedding.id = randomUUID();
      wedding.slug = "ani-" + wedding.id;
    }
  }
  const linked = await database
    .collection<CheckoutOrder>("checkout_orders")
    .updateOne(
      {
        id: order.id,
        user_id: owner.id,
        status: "paid",
        payment_status: "paid",
        digital_memory_organization_id: { $exists: false },
      },
      { $set: { digital_memory_organization_id: wedding.id, updated_at: now } },
      { session },
    );
  if (!linked.modifiedCount)
    throw new HttpError(409, "Sipariş başka bir oturumda değiştirildi.");

  await bindCheckoutOwner(database, session, owner, wedding);
  if (!existing) await weddings.insertOne(wedding, { session });
  return { id: wedding.id, created: !existing };
}
