"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CircleAlert,
  Clock3,
  Landmark,
  PackageOpen,
  ReceiptText,
} from "lucide-react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { api } from "@/lib/api";
import type { CartItem, CheckoutOrder } from "@/lib/models";
import { checkoutOrderStatusLabel } from "@/lib/checkout-order";
import styles from "./orders.module.css";

const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});
const productName = (item: CartItem) =>
  item.product_category === "qr-wedding-paketleri"
    ? item.product_slug
        .split("-")
        .map(
          (part) => part.charAt(0).toLocaleUpperCase("tr-TR") + part.slice(1),
        )
        .join(" ")
    : item.product_snapshot.name;

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ["checkout-orders"],
    queryFn: () => api<{ items: CheckoutOrder[] }>("/checkout/orders"),
  });
  const items = orders.data?.items || [];
  const awaiting = items.filter(
    (order) => order.payment_status === "pending" && order.status !== "awaiting_quote" && order.status !== "quote_ready",
  ).length;
  const paid = items.filter((order) => order.payment_status === "paid").length;

  return (
    <AdminShell>
      <div className={styles.page}>
        <header className={styles.heading}>
          <div>
            <p>SİPARİŞLERİM</p>
            <h1>Sipariş geçmişiniz</h1>
            <span>
              Ödeme durumunu, organizasyon bilgisini ve satın aldığınız ürünleri
              takip edin.
            </span>
          </div>
          <Link href="/urunlerimiz/tum-urunler">Ürünleri keşfet</Link>
        </header>
        <section className={styles.metrics} aria-label="Sipariş özeti">
          <article>
            <ReceiptText />
            <span>
              Toplam sipariş<strong>{items.length}</strong>
            </span>
          </article>
          <article>
            <Clock3 />
            <span>
              Ödeme bekleyen<strong>{awaiting}</strong>
            </span>
          </article>
          <article>
            <PackageOpen />
            <span>
              Tamamlanan<strong>{paid}</strong>
            </span>
          </article>
        </section>
        {orders.isLoading ? (
          <div className={styles.state}>Siparişleriniz yükleniyor…</div>
        ) : orders.isError ? (
          <div className={`${styles.state} ${styles.error}`}>
            <CircleAlert /> Siparişler yüklenemedi. Lütfen tekrar deneyin.
          </div>
        ) : !items.length ? (
          <div className={styles.empty}>
            <PackageOpen />
            <h2>Henüz siparişiniz yok</h2>
            <p>
              Beğendiğiniz tasarımı seçip sepetten siparişinizi
              tamamlayabilirsiniz.
            </p>
            <Link href="/urunlerimiz/tum-urunler">Ürünleri incele</Link>
          </div>
        ) : (
          <section className={styles.list} aria-label="Sipariş listesi">
            {items.map((order) => (
              <article className={styles.order} key={order.id}>
                <header>
                  <div>
                    <span>Sipariş numarası</span>
                    <strong>{order.order_number}</strong>
                  </div>
                  <em data-status={order.status}>{checkoutOrderStatusLabel[order.status]}</em>
                </header>
                <div className={styles.orderBody}>
                  <div className={styles.organization}>
                    <h2>{order.organization.title}</h2>
                    <p>
                      <CalendarDays />{" "}
                      {order.organization.event_date || "Tarih belirtilmedi"}
                    </p>
                    <p>
                      {order.organization.event_type}
                      {order.organization.city
                        ? ` · ${order.organization.city}`
                        : ""}
                    </p>
                    {order.status === "awaiting_online" || order.status === "awaiting_transfer" ? (
                      <Link href={`/checkout?order=${order.id}`}>Ödeme bilgilerini aç</Link>
                    ) : null}
                    {order.status === "quote_ready" && <Link href={`/checkout?order=${order.id}`}>Teklifi incele</Link>}
                    {order.digital_memory_organization_id || order.physical_invitation_organization_id ? (
                      <Link href={`/admin/${order.digital_memory_organization_id || order.physical_invitation_organization_id}`}>
                        Organizasyonu aç
                      </Link>
                    ) : null}
                    {order.invitation_organization_id ? (
                      <Link href={`/admin/${order.invitation_organization_id}/invitation`}>
                        Davetiye stüdyosunu aç
                      </Link>
                    ) : null}
                  </div>
                  <div className={styles.products}>
                    {order.invitation_draft_id ? <div>
                      <PackageOpen />
                      <span><strong>Dijital davetiye</strong></span>
                    </div> : null}
                    {order.cart_snapshot.map((item) => (
                      <div key={item.id}>
                        <PackageOpen />
                        <span>
                          <strong>{productName(item)}</strong>
                          <small>
                            {item.product_category === "qr-wedding-paketleri"
                              ? item.package_snapshot.name
                              : "Fiziksel davetiye"}
                          </small>
                        </span>
                      </div>
                    ))}
                  </div>
                  <dl>
                    <div>
                      <dt>Ödeme yöntemi</dt>
                      <dd>
                        <Landmark />{" "}
                        {order.payment_method === "bank_transfer"
                          ? "Havale / EFT"
                          : "Online ödeme"}
                      </dd>
                    </div>
                    <div>
                      <dt>Sipariş tarihi</dt>
                      <dd>
                        {new Date(order.created_at).toLocaleDateString("tr-TR")}
                      </dd>
                    </div>
                    <div className={styles.total}>
                      <dt>Toplam</dt>
                      <dd>{order.status === "awaiting_quote" ? "Teklif bekleniyor" : money.format(order.gross_cents / 100)}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
