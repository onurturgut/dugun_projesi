import test from "node:test";
import assert from "node:assert/strict";
import {
  accountCanBeLinkedToPartner,
  initialStaffRoleForBusiness,
  partnerAccountLinkInput,
} from "../src/lib/partner-account-link";

test("only active unassigned partner accounts can be linked", () => {
  assert.equal(
    accountCanBeLinkedToPartner({
      role: "partner",
      partner_id: "platform",
      disabled: false,
    }),
    true,
  );
  assert.equal(
    accountCanBeLinkedToPartner({
      role: "partner",
      partner_id: "other-business",
      disabled: false,
    }),
    false,
  );
  assert.equal(
    accountCanBeLinkedToPartner({
      role: "platform",
      partner_id: null,
      disabled: false,
    }),
    false,
  );
  assert.equal(
    accountCanBeLinkedToPartner({
      role: "partner",
      partner_id: null,
      disabled: true,
    }),
    false,
  );
});

test("linked account receives the business-appropriate owner role", () => {
  assert.equal(initialStaffRoleForBusiness(["venue"]), "partner_owner");
  assert.equal(initialStaffRoleForBusiness(["photography"]), "photographer");
  assert.equal(initialStaffRoleForBusiness(["print_vendor"]), "print_vendor");
});

test("link payload is strict and requires a UUID account id", () => {
  assert.equal(
    partnerAccountLinkInput.safeParse({ account_id: crypto.randomUUID() })
      .success,
    true,
  );
  assert.equal(
    partnerAccountLinkInput.safeParse({
      account_id: "account",
      partner_id: "other",
    }).success,
    false,
  );
});
