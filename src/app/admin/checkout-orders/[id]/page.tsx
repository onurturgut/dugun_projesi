"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { accountHasPermission } from "@/lib/access-control";
import { api, type Account } from "@/lib/api";
import { canConfirmCheckoutTransfer } from "@/lib/checkout-order";
import {
  CheckoutOrderCard,
  checkoutMoney,
  type AdminCheckoutOrder,
} from "../CheckoutOrderCard";
import { DigitalMemoryOrderDetails } from "../DigitalMemoryOrderDetails";
import styles from "../../orders/orders.module.css";

export default function CheckoutOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Account>("/auth/me"),
  });
  const path = `/admin/checkout-orders/${id}`;
  const order = useQuery({
    queryKey: ["admin-checkout-order", id],
    queryFn: () => api<AdminCheckoutOrder>(path),
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const mayConfirm =
    me.data?.role === "platform" &&
    accountHasPermission(me.data, "commission.manage");

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const reference = new FormData(event.currentTarget).get("reference");
    setBusy(true);
    setError("");
    try {
      await api(path, { method: "POST", body: JSON.stringify({ reference }) });
      setConfirmed(true);
      await Promise.all([
        order.refetch(),
        queryClient.invalidateQueries({ queryKey: ["admin-checkout-orders"] }),
      ]);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Ödeme doğrulanamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className={styles.page}>
        <header className={styles.heading}>
          <h1>Sipariş ayrıntıları</h1>
          <Link href="/admin/checkout-orders">Siparişlere dön</Link>
        </header>
        {order.isLoading ? <p role="status">Sipariş yükleniyor…</p> : null}
        {order.error ? <p role="alert">{order.error.message}</p> : null}
        {order.data ? (
          <>
            <CheckoutOrderCard order={order.data} />
            <DigitalMemoryOrderDetails items={order.data.cart_snapshot} />
          </>
        ) : null}
        {confirmed ? <p role="status">Ödeme doğrulandı.</p> : null}
        {mayConfirm &&
        !confirmed &&
        order.data &&
        canConfirmCheckoutTransfer(order.data) ? (
          <form
            className="admin-panel"
            onSubmit={(event) => void verify(event)}
          >
            <h2>Havale / EFT doğrulaması</h2>
            <p>
              Banka kaydını {order.data.order_number} numaralı sipariş ve{" "}
              {checkoutMoney.format(order.data.gross_cents / 100)} tutarıyla
              karşılaştırın.
            </p>
            <label className="form-field">
              Banka işlem referansı
              <input
                name="reference"
                minLength={3}
                maxLength={120}
                required
                disabled={busy}
              />
            </label>
            {error ? <p role="alert">{error}</p> : null}
            <button
              className="admin-button primary"
              type="submit"
              disabled={busy}
            >
              {busy ? "Doğrulanıyor…" : "Ödemeyi doğrula"}
            </button>
          </form>
        ) : null}
      </div>
    </AdminShell>
  );
}
