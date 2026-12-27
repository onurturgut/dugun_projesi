import type { Db } from "mongodb";
import { z } from "zod";
import { HttpError } from "./access";
import { commissionPartners, reportCommissionAmount } from "./commission-partners";

type SalesTotals = { count: number; gross: number; commission: number };
type AccountTotal = { _id: string; paid: number; planned: number };

export async function financeDashboard(database: Db, params: URLSearchParams) {
  const { from, to } = z.object({
    from: z.string().date().optional(),
    to: z.string().date().optional(),
  }).parse(Object.fromEntries(params));
  if (from && to && from > to) throw new HttpError(400, "Tarih aralığını kontrol edin.");
  const dates = {
    ...(from && { $gte: new Date(from + "T00:00:00+03:00").toISOString() }),
    ...(to && { $lte: new Date(to + "T23:59:59.999+03:00").toISOString() }),
  };
  const matchDate = from || to ? { paymentDate: dates } : {};
  const businesses = await commissionPartners(database, undefined, undefined, true);
  const commission = reportCommissionAmount(businesses.map((business) => business.id));
  const [sales, accounts] = await Promise.all([
    database.collection("checkout_orders").aggregate<SalesTotals>([
      { $match: { status: "paid", payment_status: "paid" } },
      { $project: {
        paymentDate: { $ifNull: ["$transfer_confirmation.confirmed_at", "$updated_at", "$created_at"] },
        gross: "$gross_cents", commission: "$referral_commission.amount_cents",
      } },
      { $match: matchDate },
      { $unionWith: { coll: "sales", pipeline: [
        { $match: { status: "paid" } },
        { $project: {
          paymentDate: { $ifNull: ["$paid_at", "$occurred_at"] },
          wedding_id: 1, gross: "$gross_cents", commission,
        } },
        { $match: matchDate },
        // A paid checkout can already cover the organization created from it.
        { $lookup: {
          from: "checkout_orders", localField: "wedding_id", foreignField: "digital_memory_organization_id",
          pipeline: [{ $match: { status: "paid" } }, { $limit: 1 }], as: "memory",
        } },
        { $lookup: {
          from: "checkout_orders", localField: "wedding_id", foreignField: "invitation_organization_id",
          pipeline: [{ $match: { status: "paid" } }, { $limit: 1 }], as: "invitation",
        } },
        { $lookup: {
          from: "checkout_orders", localField: "wedding_id", foreignField: "physical_invitation_organization_id",
          pipeline: [{ $match: { status: "paid" } }, { $limit: 1 }], as: "physical",
        } },
        { $match: { "memory.0": { $exists: false }, "invitation.0": { $exists: false }, "physical.0": { $exists: false } } },
      ] } },
      { $group: { _id: null, count: { $sum: 1 }, gross: { $sum: "$gross" }, commission: { $sum: "$commission" } } },
    ]).next(),
    database.collection("expense_records").aggregate<AccountTotal>([
      { $match: {
        archived_at: null,
        ...(from || to ? { payment_date: { ...(from && { $gte: from }), ...(to && { $lte: to }) } } : {}),
      } },
      { $group: {
        _id: { $ifNull: ["$payment_account", ""] },
        paid: { $sum: { $cond: [{ $eq: ["$payment_status", "paid"] }, "$amount_cents", 0] } },
        planned: { $sum: { $cond: [{ $eq: ["$payment_status", "planned"] }, "$amount_cents", 0] } },
      } },
      { $sort: { paid: -1, _id: 1 } },
    ]).toArray(),
  ]);
  return {
    sales: sales?.gross ?? 0,
    count: sales?.count ?? 0,
    commission: sales?.commission ?? 0,
    paid: accounts.reduce((sum, account) => sum + account.paid, 0),
    planned: accounts.reduce((sum, account) => sum + account.planned, 0),
    accounts: accounts.map(({ _id, paid, planned }) => ({ name: _id, paid, planned })),
  };
}
