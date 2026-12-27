"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { accountHasPermission } from "@/lib/access-control";
import { api, type Account } from "@/lib/api";
import { canConfirmCheckoutPayment } from "@/lib/checkout-order";
import {
  CheckoutOrderCard,
  type AdminCheckoutOrder,
} from "./CheckoutOrderCard";
import styles from "../orders/orders.module.css";

export default function CheckoutOrdersPage() {
  const [page, setPage] = useState(1);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Account>("/auth/me"),
  });
  const orders = useQuery({
    queryKey: ["admin-checkout-orders", page],
    queryFn: () =>
      api<{ items: AdminCheckoutOrder[]; pages: number }>(
        `/admin/checkout-orders?page=${page}`,
      ),
    retry: false,
  });
  const mayConfirm =
    me.data?.role === "platform" &&
    accountHasPermission(me.data, "commission.manage");
  return (
    <AdminShell>
      <div className={styles.page}>
        <header className={styles.heading}>
          <h1>Siparişler</h1>
        </header>
        {orders.isLoading ? <p role="status">Siparişler yükleniyor…</p> : null}
        {orders.error ? <p role="alert">{orders.error.message}</p> : null}
        {orders.data?.items.length === 0 ? <p>Henüz sipariş yok.</p> : null}
        <section className={styles.list} aria-label="Sipariş listesi">
          {orders.data?.items.map((order) => (
            <CheckoutOrderCard
              key={order.id}
              order={order}
              actions={
                <Link
                  className="admin-button primary"
                  href={`/admin/checkout-orders/${order.id}`}
                >
                  {mayConfirm && order.status === "awaiting_quote" ? "Teklif hazırla" : mayConfirm && canConfirmCheckoutPayment(order)
                    ? "Ödemeyi doğrula"
                    : order.cart_snapshot.some(
                          (item) =>
                            item.product_category === "qr-wedding-paketleri",
                        )
                      ? "Form bilgilerini gör"
                      : "Sipariş ayrıntıları"}
                </Link>
              }
            />
          ))}
        </section>
        {(orders.data?.pages || 1) > 1 ? (
          <nav aria-label="Sipariş sayfaları">
            <button
              className="admin-button"
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Önceki
            </button>
            <span>
              {" "}
              {page} / {orders.data?.pages}{" "}
            </span>
            <button
              className="admin-button"
              type="button"
              disabled={page >= (orders.data?.pages || 1)}
              onClick={() => setPage(page + 1)}
            >
              Sonraki
            </button>
          </nav>
        ) : null}
      </div>
    </AdminShell>
  );
}
