import type { ClientSession, Db } from "mongodb";
import type { SaleRecord } from "../models";

export type CommissionPartner = { id: string; name: string };
const excludedIds = ["platform", "demo-partner"];

export function reportedCommission(sale: SaleRecord, businesses: Map<string, string>) {
  const id = sale.commission_partner_id === undefined ? sale.partner_id : sale.commission_partner_id;
  const name = id && !excludedIds.includes(id) && (sale.commission_partner_name || businesses.get(id));
  const eligible = Boolean(name && sale.commission_cents > 0);
  return {
    commission_partner_id: eligible ? id : null,
    commission_partner_name: eligible ? name : null,
    commission_cents: eligible ? sale.commission_cents : 0,
    commission_rate_bps: eligible ? sale.commission_rate_bps : 0,
  };
}

export function reportCommissionAmount(businessIds: string[]) {
  return {
    $cond: [
      { $or: [
        { $in: ["$commission_partner_id", businessIds] },
        { $and: [
          { $eq: [{ $type: "$commission_partner_id" }, "missing"] },
          { $in: ["$partner_id", businessIds] },
        ] },
        { $and: [
          { $eq: [{ $type: "$commission_partner_id" }, "string"] },
          { $not: [{ $in: ["$commission_partner_id", excludedIds] }] },
          { $gt: ["$commission_partner_name", ""] },
        ] },
      ] },
      "$commission_cents",
      0,
    ],
  };
}

export function partnerSaleScope(partnerId: string) {
  return {
    $or: [
      { commission_partner_id: partnerId },
      { commission_partner_id: { $exists: false }, partner_id: partnerId, commission_cents: { $gt: 0 } },
    ],
  };
}

export async function commissionPartners(database: Db, id?: string, session?: ClientSession, historical = false) {
  return database.collection("partners").aggregate<CommissionPartner>([
    { $match: {
      id: { $nin: excludedIds, ...(id !== undefined && { $eq: id }) },
      ...(!historical && { active: true }),
      temporary: { $exists: false },
    } },
    { $lookup: {
      from: "users",
      localField: "id",
      foreignField: "partner_id",
      pipeline: [
        { $match: { role: "partner", ...(!historical && { disabled: { $ne: true } }) } },
        { $limit: 1 },
      ],
      as: "accounts",
    } },
    { $match: { "accounts.0": { $exists: true } } },
    { $project: { _id: 0, id: 1, name: 1 } },
    { $sort: { name: 1, id: 1 } },
  ], { session }).toArray();
}
