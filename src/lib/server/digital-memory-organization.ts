import type { ClientSession, Db } from "mongodb";
import { randomUUID } from "node:crypto";
import type { CheckoutOrder, Wedding } from "../models";
import { digitalMemoryWedding } from "../digital-memory-organization";
import { HttpError } from "./access";
import { bindCheckoutOwner, checkoutOrganization, checkoutOwner } from "./checkout-owner";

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
    { $or: [{ "digital_memory.order_id": order.id }, { "digital_memory.additional_order_ids": order.id }] },
    { session, projection: { id: 1, owner_id: 1, partner_id: 1 } },
  );
  const target = existing ?? await checkoutOrganization(database, session, owner, wedding.wedding_date || "");
  if (target) {
    if (
      existing && (existing.owner_id !== owner.id || existing.partner_id !== wedding.partner_id)
    )
      throw new HttpError(
        409,
        "Sipariş başka bir hesaba bağlı. Organizasyon sahipliğini kontrol edin.",
      );
    wedding.id = target.id;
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
  if (!target) {
    await weddings.insertOne(wedding, { session });
  } else if (!existing) {
    const changes = target.digital_memory
      ? { $push: {
          "digital_memory.items": { $each: wedding.digital_memory!.items },
          "digital_memory.additional_order_ids": order.id,
        }, $set: { updated_at: now } }
      : { $set: {
          digital_memory: wedding.digital_memory,
          upload_days: wedding.upload_days,
          trash_days: wedding.trash_days,
          uploads_open_at: wedding.uploads_open_at,
          uploads_close_at: wedding.uploads_close_at,
          expires_at: wedding.expires_at,
          upload_enabled: true,
          lifecycle_status: wedding.lifecycle_status,
          commercial_status: wedding.commercial_status,
          published_at: wedding.published_at,
          published_by: wedding.published_by,
          updated_at: now,
        } };
    await weddings.updateOne({ id: target.id, owner_id: owner.id, partner_id: wedding.partner_id }, changes, { session });
  }
  return { id: wedding.id, created: !target };
}
