import { test } from "node:test";
import assert from "node:assert/strict";
import {
  breakEvenGrossCents,
  calculateCommissionCents,
  commissionRateForOrdinal,
  extraQuantity,
  monthlyBreakEvenUnits,
  netFromVatIncluded,
  profitability,
} from "../src/lib/finance";
import {
  businessPosition,
  freezePaymentPlan,
  guestCommissionAccrualStatus,
  validatePaymentPlanInstallments,
} from "../src/lib/finance-mvp";
import type { PaymentPlanTemplate } from "../src/lib/models";

const policy = {
  policy_id: "p",
  version: 1,
  base_rate_bps: 3000,
  threshold: 10,
  elevated_rate_bps: 4000,
  tiered: true,
  qualifying_package_codes: ["plan-2", "plan-3"] as const,
  effective_from: "2026-01-01T00:00:00.000Z",
};

test("10th sale stays at base rate and 11th uses elevated rate", () => {
  assert.equal(commissionRateForOrdinal(policy, "plan-2", 10), 3000);
  assert.equal(commissionRateForOrdinal(policy, "plan-2", 11), 4000);
  assert.equal(commissionRateForOrdinal(policy, "plan-1", null), 3000);
});

test("VAT and commission use integer cents", () => {
  assert.equal(netFromVatIncluded(500_000, 2000), 416_667);
  assert.equal(calculateCommissionCents(416_667, 3000), 125_000);
});

test("extra QR quantity excludes package-included units", () => {
  assert.equal(extraQuantity(10, 15), 5);
  assert.equal(extraQuantity(10, 7), 0);
});

test("profitability and break-even include proportional fees", () => {
  const result = profitability({
    gross_cents: 500_000,
    vat_rate_bps: 2000,
    variable_cost_cents: 50_000,
    commission_rate_bps: 3000,
    payment_rate_bps: 200,
  });
  assert.equal(result.contribution_cents, 231_667);
  assert.equal(breakEvenGrossCents({ vat_rate_bps: 2000, variable_cost_cents: 50_000, commission_rate_bps: 3000, payment_rate_bps: 200 }), 88_758);
  assert.equal(monthlyBreakEvenUnits(1_000_000, 231_667), 5);
  assert.equal(monthlyBreakEvenUnits(1_000_000, 0), null);
});

const paymentPlan: PaymentPlanTemplate = {
  id: "plan-50-50",
  name: "Yarısı şimdi, yarısı etkinlikten önce",
  description: "Manuel tanımlanan plan",
  version: 3,
  active: true,
  installments: [
    { id: "deposit", label: "Kapora", percentage_bps: 5000, due_rule: "on_approval", days_before_event: null },
    { id: "balance", label: "Kalan", percentage_bps: 5000, due_rule: "days_before_event", days_before_event: 7 },
  ],
  created_at: "2026-12-01T09:00:00.000Z",
  created_by: "admin",
  updated_at: "2026-12-01T09:00:00.000Z",
  updated_by: "admin",
};

test("manual payment plans require unique installments totaling one hundred percent", () => {
  assert.doesNotThrow(() => validatePaymentPlanInstallments(paymentPlan.installments));
  assert.throws(
    () => validatePaymentPlanInstallments([{ ...paymentPlan.installments[0], percentage_bps: 4000 }]),
    /%100/,
  );
});

test("organization payment plan snapshot does not mutate with the catalog", () => {
  const snapshot = freezePaymentPlan(paymentPlan, "platform-admin", "2026-12-01T10:00:00.000Z", "Müşteri talebi");
  paymentPlan.installments[0].label = "Değişti";
  assert.equal(snapshot.installments[0].label, "Kapora");
  assert.equal(snapshot.template_version, 3);
  assert.equal(snapshot.override_reason, "Müşteri talebi");
});

test("partner payable is shown separately and never offsets receivable automatically", () => {
  assert.deepEqual(
    businessPosition({ shineQrReceivableCents: 500_000, partnerCommissionPayableCents: 80_000 }),
    { receivable_cents: 500_000, payable_cents: 80_000, informational_net_cents: 420_000, automatically_offset: false },
  );
});

test("guest commission becomes payable when the guest payment is approved", () => {
  assert.equal(guestCommissionAccrualStatus(false), "pending_payment");
  assert.equal(guestCommissionAccrualStatus(true), "payable");
});
