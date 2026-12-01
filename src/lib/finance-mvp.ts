import type {
  PaymentPlanSnapshot,
  PaymentPlanTemplate,
} from "./models";

export function validatePaymentPlanInstallments(
  installments: PaymentPlanTemplate["installments"],
) {
  if (!installments.length) throw new Error("Ödeme planında en az bir taksit bulunmalı.");
  const ids = new Set<string>();
  let total = 0;
  for (const installment of installments) {
    if (ids.has(installment.id)) throw new Error("Taksit kimlikleri benzersiz olmalı.");
    ids.add(installment.id);
    if (!Number.isInteger(installment.percentage_bps) || installment.percentage_bps <= 0)
      throw new Error("Taksit oranları pozitif tam sayı olmalı.");
    if (
      installment.due_rule === "days_before_event" &&
      (!Number.isInteger(installment.days_before_event) ||
        (installment.days_before_event ?? -1) < 0)
    )
      throw new Error("Etkinlik öncesi vade günü geçerli olmalı.");
    if (installment.due_rule === "on_approval" && installment.days_before_event !== null)
      throw new Error("Onay anında vadelenen taksitte gün farkı bulunamaz.");
    total += installment.percentage_bps;
  }
  if (total !== 10_000) throw new Error("Taksit oranlarının toplamı %100 olmalı.");
}

export function freezePaymentPlan(
  template: PaymentPlanTemplate,
  actorId: string,
  selectedAt: string,
  overrideReason: string | null = null,
): PaymentPlanSnapshot {
  validatePaymentPlanInstallments(template.installments);
  return {
    template_id: template.id,
    template_version: template.version,
    name: template.name,
    installments: template.installments.map((item) => ({ ...item })),
    selected_at: selectedAt,
    selected_by: actorId,
    override_reason: overrideReason,
  };
}

export function businessPosition(input: {
  shineQrReceivableCents: number;
  partnerCommissionPayableCents: number;
}) {
  return {
    receivable_cents: input.shineQrReceivableCents,
    payable_cents: input.partnerCommissionPayableCents,
    informational_net_cents:
      input.shineQrReceivableCents - input.partnerCommissionPayableCents,
    automatically_offset: false as const,
  };
}

export function guestCommissionAccrualStatus(paymentApproved: boolean) {
  return paymentApproved ? "payable" : "pending_payment";
}
