"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/admin/AdminShell";
import { api } from "@/lib/api";
import type { CheckoutOrder } from "@/lib/models";

type PendingOrder = Pick<
  CheckoutOrder,
  "id" | "order_number" | "gross_cents" | "organization" | "partner_reference"
>;
const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});

export default function InvitationPaymentsPage() {
  const orders = useQuery({
    queryKey: ["pending-invitation-payments"],
    queryFn: () => api<{ items: PendingOrder[] }>("/admin/invitation-payments"),
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm(event: FormEvent<HTMLFormElement>, orderId: string) {
    event.preventDefault();
    const reference = new FormData(event.currentTarget).get("reference");
    setBusy(true);
    setError("");
    try {
      await api("/admin/invitation-payments", {
        method: "POST",
        body: JSON.stringify({ order_id: orderId, reference }),
      });
      await orders.refetch();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Ödeme onaylanamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <section className="admin-panel">
        <h1>Dijital davetiye ödemeleri</h1>
        <p>
          Hesaba ulaşan havaleyi sipariş numarası ve tutarla karşılaştırıp
          onaylayın.
        </p>
        {orders.isLoading ? <p>Ödemeler yükleniyor…</p> : null}
        {orders.isError || error ? (
          <p role="alert">{error || "Ödemeler yüklenemedi."}</p>
        ) : null}
        {orders.data?.items.length === 0 ? (
          <p>Onay bekleyen ödeme yok.</p>
        ) : null}
        {orders.data?.items.map((order) => (
          <form
            className="admin-panel"
            key={order.id}
            onSubmit={(event) => void confirm(event, order.id)}
          >
            <h2>{order.organization.title}</h2>
            <p>
              {order.order_number} · {money.format(order.gross_cents / 100)}
            </p>
            {order.partner_reference ? (
              <p>Partner · {order.partner_reference.partner_name}</p>
            ) : null}
            <label className="form-field">
              Banka işlem referansı
              <input name="reference" minLength={3} maxLength={120} required />
            </label>
            <button
              className="admin-button primary"
              disabled={busy}
              type="submit"
            >
              Ödemeyi onayla
            </button>
          </form>
        ))}
      </section>
    </AdminShell>
  );
}
