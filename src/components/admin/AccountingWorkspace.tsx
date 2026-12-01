"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  nextAccountingDocumentStatuses,
  type AccountingDocumentStatus,
} from "@/lib/accounting-documents";
import { api } from "@/lib/api";
import type {
  AccountingDocument,
  BankTransaction,
  PaymentRecord,
  ServicePayoutLedgerEntry,
} from "@/lib/models";

const money = (cents: number) =>
  new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
  }).format(cents / 100);

type Beneficiary = {
  id: string;
  beneficiary_type: string;
  beneficiary_id: string;
  accrued_cents: number;
  paid_cents: number;
  open_cents: number;
  entries: ServicePayoutLedgerEntry[];
};

const documentStatusLabels: Record<AccountingDocumentStatus, string> = {
  draft: "Taslak",
  pending_approval: "Onay bekliyor",
  submitted: "Gönderildi",
  accepted: "Kabul edildi",
  rejected: "Reddedildi",
  cancelled: "İptal",
};

const beneficiaryLabel = (type: string) => {
  if (type === "photographer") return "Fotoğrafçı";
  if (type === "originating_partner") return "İşletme";
  return "Platform";
};

export function AccountingWorkspace({ embedded = false }: { embedded?: boolean }) {
  const queryClient = useQueryClient();
  const [csvError, setCsvError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const payments = useQuery({
    queryKey: ["accounting-payments"],
    queryFn: () => api<PaymentRecord[]>("/admin/payments"),
  });
  const documents = useQuery({
    queryKey: ["accounting-documents"],
    queryFn: () => api<AccountingDocument[]>("/admin/accounting-documents"),
  });
  const banks = useQuery({
    queryKey: ["bank-transactions"],
    queryFn: () => api<BankTransaction[]>("/admin/bank-transactions"),
  });
  const beneficiaries = useQuery({
    queryKey: ["beneficiary-accounts"],
    queryFn: () => api<Beneficiary[]>("/admin/beneficiary-accounts"),
  });
  const match = useMutation({
    mutationFn: ({ bankId, paymentId }: { bankId: string; paymentId: string }) =>
      api(`/admin/bank-transactions/${bankId}/match`, {
        method: "POST",
        body: JSON.stringify({ payment_id: paymentId }),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bank-transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["accounting-payments"] }),
      ]);
    },
    onError: (cause) =>
      setCsvError(
        cause instanceof Error ? cause.message : "Banka hareketi eşleştirilemedi.",
      ),
  });
  const updateDocument = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: AccountingDocumentStatus;
    }) =>
      api(`/admin/accounting-documents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onMutate: () => setDocumentError(""),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["accounting-documents"],
      });
    },
    onError: (cause) =>
      setDocumentError(
        cause instanceof Error ? cause.message : "Belge durumu güncellenemedi.",
      ),
  });

  async function importCsv(file: File) {
    setCsvError("");
    const lines = (await file.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter(Boolean);
    const headers = lines.shift()?.split(",").map((value) => value.trim()) || [];
    const required = [
      "account_name",
      "occurred_at",
      "amount",
      "direction",
      "reference",
      "description",
    ];
    if (required.some((key) => !headers.includes(key))) {
      setCsvError(`CSV başlıkları gerekli: ${required.join(", ")}`);
      return;
    }
    try {
      for (const line of lines) {
        const values = line.split(",");
        const row = Object.fromEntries(
          headers.map((key, index) => [key, values[index]?.trim() || ""]),
        );
        const amountCents = Math.round(Number(row.amount.replace(",", ".")) * 100);
        await api("/admin/bank-transactions", {
          method: "POST",
          body: JSON.stringify({
            account_name: row.account_name,
            occurred_at: new Date(row.occurred_at).toISOString(),
            amount_cents: amountCents,
            direction: row.direction,
            reference: row.reference,
            description: row.description,
            partner_id: null,
          }),
        });
      }
      await queryClient.invalidateQueries({ queryKey: ["bank-transactions"] });
    } catch (cause) {
      setCsvError(
        cause instanceof Error ? cause.message : "CSV içe aktarılamadı.",
      );
    }
  }

  const content = (
    <>
      <div className="admin-heading">
        <div>
          <p className="admin-kicker">ÖN MUHASEBE</p>
          <h1>Muhasebe işlemleri</h1>
          <p className="admin-subtitle">
            Lehtar carileri, belge durumları ve banka mutabakatı.
          </p>
        </div>
      </div>
      <section className="admin-panel">
        <h2>Lehtar cari hesapları</h2>
        <div className="accounting-card-grid">
          {beneficiaries.data?.map((item) => (
            <article key={item.id}>
              <strong>{beneficiaryLabel(item.beneficiary_type)}</strong>
              <small>{item.beneficiary_id}</small>
              <span>
                Tahakkuk <b>{money(item.accrued_cents)}</b>
              </span>
              <span>
                Ödenen <b>{money(item.paid_cents)}</b>
              </span>
              <span>
                Açık <b>{money(item.open_cents)}</b>
              </span>
            </article>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <h2>Muhasebe belgeleri</h2>
        {documentError ? <p className="admin-notice">{documentError}</p> : null}
        <div className="accounting-table">
          {documents.data?.map((document) => {
            const nextStatuses = nextAccountingDocumentStatuses(document.status);
            return (
              <article key={document.id}>
                <div>
                  <strong>{document.type}</strong>
                  <small>{document.sale_id}</small>
                </div>
                <b>{money(document.gross_cents)}</b>
                {nextStatuses.length ? (
                  <select
                    value=""
                    disabled={updateDocument.isPending}
                    onChange={(event) => {
                      const status = event.target.value as AccountingDocumentStatus;
                      if (status)
                        updateDocument.mutate({ id: document.id, status });
                    }}
                  >
                    <option value="">
                      {documentStatusLabels[document.status]} · sonraki adım
                    </option>
                    {nextStatuses.map((status) => (
                      <option key={status} value={status}>
                        {documentStatusLabels[status]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span>{documentStatusLabels[document.status]}</span>
                )}
              </article>
            );
          })}
        </div>
      </section>
      <section className="admin-panel">
        <div className="admin-section-heading">
          <div>
            <span>BANKA</span>
            <h2>Hareket içe aktar ve eşleştir</h2>
          </div>
          <label className="admin-button">
            CSV seç
            <input
              hidden
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importCsv(file);
              }}
            />
          </label>
        </div>
        <p className="admin-hint">
          Başlıklar: account_name, occurred_at, amount, direction, reference,
          description. Virgül içeren açıklamalar bu temel içe aktarıcıda
          desteklenmez.
        </p>
        {csvError ? <p className="admin-notice">{csvError}</p> : null}
        <div className="accounting-table">
          {banks.data?.map((bank) => (
            <article key={bank.id}>
              <div>
                <strong>{bank.description || bank.reference}</strong>
                <small>
                  {bank.account_name} · {bank.status}
                </small>
              </div>
              <b>{money(bank.amount_cents)}</b>
              {bank.status === "unmatched" && bank.direction === "in" ? (
                <select
                  defaultValue=""
                  disabled={match.isPending}
                  onChange={(event) => {
                    if (event.target.value)
                      match.mutate({
                        bankId: bank.id,
                        paymentId: event.target.value,
                      });
                  }}
                >
                  <option value="">Tahsilatla eşleştir</option>
                  {payments.data
                    ?.filter(
                      (payment) =>
                        !payment.bank_transaction_id &&
                        payment.amount_cents === bank.amount_cents &&
                        (!bank.partner_id ||
                          bank.partner_id === payment.partner_id),
                    )
                    .map((payment) => (
                      <option value={payment.id} key={payment.id}>
                        {payment.reference} · {money(payment.amount_cents)}
                      </option>
                    ))}
                </select>
              ) : (
                <span>Eşleşti</span>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
  return embedded ? content : <AdminShell>{content}</AdminShell>;
}

