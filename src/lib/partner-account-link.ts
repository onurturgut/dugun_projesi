import { z } from "zod";
import type { Account, BusinessType, StaffRole } from "./models";

export const partnerAccountLinkInput = z
  .object({
    account_id: z.string().uuid(),
  })
  .strict();

export function initialStaffRoleForBusiness(
  businessTypes: BusinessType[],
): StaffRole {
  if (businessTypes.includes("photography")) return "photographer";
  if (businessTypes.includes("print_vendor")) return "print_vendor";
  return "partner_owner";
}

export function accountCanBeLinkedToPartner(
  account: Pick<Account, "role" | "partner_id" | "disabled">,
) {
  return (
    account.role === "partner" &&
    !account.disabled &&
    (!account.partner_id || account.partner_id === "platform")
  );
}
