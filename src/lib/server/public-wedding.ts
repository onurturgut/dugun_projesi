import "server-only";
import type { Filter } from "mongodb";
import { digitalInvitationAccessEnabled } from "../digital-invitation";
import type { Wedding } from "../models";
import { db } from "./db";

const visible: Filter<Wedding> = {
  lifecycle_status: { $nin: ["draft", "archived"] },
  purged_at: null,
};

export async function findPublicWeddingById(id: string) {
  return (await db()).collection<Wedding>("weddings").findOne({
    ...visible, id, "digital_invitation.status": "published",
  });
}

export async function findPublicWedding(slug: string) {
  const weddings = (await db()).collection<Wedding>("weddings");
  const original = await weddings.findOne({ slug, ...visible });
  if (original) return original;

  const code = slug.match(/^[a-z0-9-]+-([a-f0-9]{8})([a-f0-9]{4})$/);
  if (!code) return null;
  const matches = await weddings.find({
    ...visible,
    id: { $regex: `^${code[1]}-${code[2]}-` },
    "digital_invitation.status": "published",
  }).limit(2).toArray();
  // An ambiguous short code must never resolve to an arbitrary couple.
  return matches.length === 1 && digitalInvitationAccessEnabled(matches[0]) ? matches[0] : null;
}
