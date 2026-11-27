export type AccountingDocumentStatus =
  | "draft"
  | "pending_approval"
  | "submitted"
  | "accepted"
  | "rejected"
  | "cancelled";

const transitions: Record<
  AccountingDocumentStatus,
  readonly AccountingDocumentStatus[]
> = {
  draft: ["pending_approval", "cancelled"],
  pending_approval: ["draft", "submitted", "rejected", "cancelled"],
  submitted: ["accepted", "rejected"],
  accepted: [],
  rejected: ["draft", "cancelled"],
  cancelled: [],
};

export function canTransitionAccountingDocument(
  from: AccountingDocumentStatus,
  to: AccountingDocumentStatus,
) {
  return transitions[from].includes(to);
}

export function nextAccountingDocumentStatuses(
  from: AccountingDocumentStatus,
) {
  return transitions[from];
}
