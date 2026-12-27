"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { accountHasPermission } from "@/lib/access-control";
import { api, type Account } from "@/lib/api";
import {
  canConfirmCheckoutPayment,
  isDigitalMemoryOrder,
} from "@/lib/checkout-order";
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
  const [confirmation, setConfirmation] = useState("");
  const mayConfirm =
    me.data?.role === "platform" &&
    accountHasPermission(me.data, "commission.manage");
  const canCreateMissingOrganization =
    mayConfirm &&
    me.data &&
    accountHasPermission(me.data, "organization.create") &&
    order.data &&
    isDigitalMemoryOrder(order.data) &&
    order.data.status === "paid" &&
    order.data.payment_status === "paid" &&
    !order.data.digital_memory_organization_id;

  async function createOrganization() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api(`${path}/organization`, { method: "POST" });
      await refreshOrders();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Organizasyon oluşturulamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function refreshOrders() {
    await Promise.all([
      order.refetch(),
      queryClient.invalidateQueries({ queryKey: ["admin-checkout-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-weddings"] }),
    ]);
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const reference = new FormData(event.currentTarget).get("reference");
    setBusy(true);
    setError("");
    try {
      const result = await api<{ already_confirmed?: boolean }>(path, {
        method: "POST",
        body: JSON.stringify({ reference, amount_cents: order.data?.gross_cents }),
      });
      setConfirmation(
        result.already_confirmed
          ? "Bu siparişin ödemesi daha önce doğrulanmış."
          : "Ödeme doğrulandı.",
      );
      await refreshOrders();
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
        {confirmation ? <p role="status">{confirmation}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {canCreateMissingOrganization ? (
          <section className="admin-panel">
            <p>
              Bu siparişin ödemesi onaylandı. Organizasyon henüz oluşturulmadı.
            </p>
            <button
              className="admin-button primary"
              type="button"
              disabled={busy}
              onClick={() => void createOrganization()}
            >
              {busy ? "Oluşturuluyor…" : "Organizasyonu oluştur"}
            </button>
          </section>
        ) : null}
        {mayConfirm &&
        !confirmation &&
        order.data &&
        canConfirmCheckoutPayment(order.data) ? (
          <form
            className="admin-panel"
            onSubmit={(event) => void verify(event)}
          >
            <h2>{order.data.payment_method === "online_link" ? "Online ödeme" : "Havale / EFT"} doğrulaması</h2>
            <p>
              İşlem kaydını {order.data.order_number} numaralı sipariş ve{" "}
              {checkoutMoney.format(order.data.gross_cents / 100)} tutarıyla
              karşılaştırın.
            </p>
            <label className="form-field">
              {order.data.payment_method === "online_link" ? "Online ödeme referansı" : "Banka işlem referansı"}
              <input
                name="reference"
                minLength={3}
                maxLength={120}
                required
                disabled={busy}
              />
            </label>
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
