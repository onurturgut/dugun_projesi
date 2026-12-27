import { MongoServerError, type ClientSession, type Db } from "mongodb";
import { z } from "zod";
import { calculateCommissionCents, fixedCommissionPolicy } from "../finance";
import type { Account, CheckoutOrder, Partner } from "../models";
import { referralPattern } from "../referral";
import { HttpError, requirePermission } from "./access";
import { mongoClient } from "./db";
import { partnerSaleScope } from "./commission-partners";

export const referralCode = z.string().trim().regex(referralPattern).toUpperCase();
type Reservation = { _id: string; partner_id: string };

export async function assignReferral(database: Db, partnerId: string, code: string) {
  const partners = database.collection<Partner>("partners");
  const reservations = database.collection<Reservation>("partner_referral_codes");
  const session = (await mongoClient()).startSession();
  try {
    return await session.withTransaction(async () => {
      const partner = await partners.findOne(
        { id: partnerId, active: true, temporary: { $exists: false } },
        { session, projection: { referral_code: 1 } },
      );
      if (!partner) throw new HttpError(409, "Aktif ve hesabı bağlı bir işletme seçin.");
      if (partner.referral_code === code) return false;
      await reservations.insertOne({ _id: code, partner_id: partnerId }, { session });
      await partners.updateOne({ id: partnerId }, { $set: { referral_code: code } }, { session });
      if (partner.referral_code) {
        await reservations.deleteOne({ _id: partner.referral_code, partner_id: partnerId }, { session });
      }
      return true;
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new HttpError(409, "Bu davet kodu zaten kullanılıyor.");
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function resolveCheckoutReference(database: Db, code: string, session?: ClientSession) {
  const reservation = await database.collection<Reservation>("partner_referral_codes")
    .findOne({ _id: code }, { session });
  const partner = reservation && await database.collection<Partner>("partners").findOne(
    { id: reservation.partner_id, referral_code: code, active: true, temporary: { $exists: false } },
    { session, projection: { id: 1, name: 1 } },
  );
  if (!partner) throw new HttpError(400, "Bu davet kodu kullanılamıyor.");
  return { code, partner_id: partner.id, partner_name: partner.name };
}

export async function recordReferralCommission(database: Db, session: ClientSession, order: CheckoutOrder, paidAt: string) {
  if (!order.partner_reference || order.referral_commission !== undefined) return;
  const policy = fixedCommissionPolicy(paidAt);
  const commission = {
    policy_id: policy.policy_id,
    policy_version: policy.version,
    eligible_net_cents: order.net_cents,
    rate_bps: policy.base_rate_bps,
    amount_cents: calculateCommissionCents(order.net_cents, policy.base_rate_bps),
  };
  await database.collection<CheckoutOrder>("checkout_orders").updateOne(
    { id: order.id, referral_commission: { $exists: false } },
    { $set: { referral_commission: commission } },
    { session },
  );
}

export async function financeOrders(database: Db, user: Account, params: URLSearchParams) {
  const platform = user.role === "platform";
  requirePermission(user, platform ? "finance.view_all" : "commission.view_own");
  if (!platform && (user.role !== "partner" || !user.partner_id)) throw new HttpError(403, "İşletme erişimi gerekli.");
  const { from, to, page, partner } = z.object({
    from: z.string().date().optional(),
    to: z.string().date().optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    partner: z.string().max(100).optional(),
    referred: z.literal("true").optional(),
  }).parse(Object.fromEntries(params));
  if (from && to && from > to) throw new HttpError(400, "Tarih aralığını kontrol edin.");
  const partnerId = platform ? partner : user.partner_id;
  const filter = {
    ...(partnerId ? { "partner_reference.partner_id": partnerId } :
      params.get("referred") === "true" ? { "partner_reference.partner_id": { $exists: true } } : {}),
    ...(from || to ? { created_at: {
      ...(from ? { $gte: new Date(from + "T00:00:00+03:00").toISOString() } : {}),
      ...(to ? { $lte: new Date(to + "T23:59:59.999+03:00").toISOString() } : {}),
    } } : {}),
  };
  const orders = database.collection<CheckoutOrder>("checkout_orders");
  const [items, totals, business, partners, organizationSales] = await Promise.all([
    orders.find(filter, { projection: {
      _id: 0, id: 1, order_number: 1, created_at: 1, status: 1, gross_cents: 1,
      partner_reference: 1, referral_commission: 1, ...(platform ? { "customer.full_name": 1 } : {}),
    } }).sort({ created_at: -1, id: -1 }).skip((page - 1) * 25).limit(25).toArray(),
    orders.aggregate<{ status: string; count: number; gross: number; commission: number }>([
      { $match: filter },
      { $group: {
        _id: { $switch: { branches: [
          { case: { $eq: ["$status", "paid"] }, then: "paid" },
          { case: { $eq: ["$status", "cancelled"] }, then: "cancelled" },
        ], default: "pending" } },
        count: { $sum: 1 }, gross: { $sum: "$gross_cents" }, commission: { $sum: "$referral_commission.amount_cents" },
      } },
      { $project: { _id: 0, status: "$_id", count: 1, gross: 1, commission: 1 } },
    ]).toArray(),
    platform ? null : database.collection<Partner>("partners").findOne(
      { id: user.partner_id!, active: true, temporary: { $exists: false } }, { projection: { referral_code: 1 } },
    ),
    platform ? orders.aggregate<{ id: string; name: string }>([
      { $match: { "partner_reference.partner_id": { $exists: true } } },
      { $group: { _id: "$partner_reference.partner_id", name: { $last: "$partner_reference.partner_name" } } },
      { $project: { _id: 0, id: "$_id", name: 1 } },
      { $sort: { name: 1 } },
    ]).toArray() : [],
    platform ? [] : database.collection("sales").find({
      ...partnerSaleScope(user.partner_id!),
      status: "paid",
      commission_cents: { $gt: 0 },
      ...(filter.created_at && { occurred_at: filter.created_at }),
    }, { projection: {
      _id: 0, id: 1, occurred_at: 1, gross_cents: 1, commission_cents: 1, commission_rate_bps: 1,
    } }).sort({ occurred_at: -1 }).toArray(),
  ]);
  return { platform, code: business?.referral_code ?? null, items, totals, partners, organizationSales };
}
