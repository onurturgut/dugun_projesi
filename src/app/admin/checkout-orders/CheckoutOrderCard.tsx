import Link from "next/link";
import type { ReactNode } from "react";
import {
  checkoutOrderStatusLabel,
  digitalMemoryOrderLabels,
} from "@/lib/checkout-order";
import type { CheckoutOrder } from "@/lib/models";
import styles from "../orders/orders.module.css";

export type AdminCheckoutOrder = Omit<CheckoutOrder, "idempotency_key">;

export const checkoutMoney = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});

const orderDate = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function CheckoutOrderCard({
  order,
  actions,
}: {
  order: AdminCheckoutOrder;
  actions?: ReactNode;
}) {
  const { customer, organization } = order;
  const organizationId =
    order.digital_memory_organization_id || order.invitation_organization_id || order.physical_invitation_organization_id;
  return (
    <article className={styles.order}>
      <header>
        <div>
          <span>Sipariş numarası</span>
          <strong>{order.order_number}</strong>
        </div>
        <em data-status={order.status}>
          {checkoutOrderStatusLabel[order.status]}
        </em>
      </header>
      <div className={styles.orderBody}>
        <div className={styles.organization}>
          <h2>{organization.title}</h2>
          <p>{organization.event_type || "Etkinlik türü belirtilmedi"}</p>
          <p>
            {[organization.event_date, organization.venue, organization.city]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {organization.note ? <p>{organization.note}</p> : null}
          {organizationId ? (
            <Link href={`/admin/${organizationId}`}>Organizasyonu aç</Link>
          ) : null}
        </div>
        <div className={styles.organization}>
          <h2>{customer.full_name}</h2>
          <p>{customer.email}</p>
          {customer.phone ? <p>{customer.phone}</p> : null}
          {customer.company_name ? <p>{customer.company_name}</p> : null}
          {customer.billing_address ? <p>{customer.billing_address}</p> : null}
          {customer.tax_number || customer.tax_office ? (
            <p>
              {[customer.tax_office, customer.tax_number]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          {order.partner_reference ? (
            <p>
              Partner · {order.partner_reference.partner_name} (
              {order.partner_reference.code})
              {order.referral_commission && (
                <> · Komisyon %{order.referral_commission.rate_bps / 100} · {checkoutMoney.format(order.referral_commission.amount_cents / 100)}</>
              )}
            </p>
          ) : null}
        </div>
        <dl>
          <div>
            <dt>Sipariş tarihi</dt>
            <dd>{orderDate.format(new Date(order.created_at))}</dd>
          </div>
          <div>
            <dt>Ödeme yöntemi</dt>
            <dd>
              {order.payment_method === "bank_transfer"
                ? "Havale / EFT"
                : "Online ödeme"}
            </dd>
          </div>
          <div>
            <dt>Ürünler</dt>
            <dd>
              {[
                ...(order.invitation_draft_id ? ["Dijital davetiye"] : []),
                ...order.cart_snapshot.map((item) => {
                  if (item.product_category !== "qr-wedding-paketleri")
                    return `${item.product_snapshot.name} · ${item.personalization.invitation_quantity ?? "Belirtilmedi"} adet`;
                  const { product, orientation } =
                    digitalMemoryOrderLabels(item);
                  return `${product} · ${item.package_snapshot.name} · QR yönü ${orientation}`;
                }),
              ].join(", ")}
            </dd>
          </div>
          <div>
            <dt>Ara toplam</dt>
            <dd>{order.status === "awaiting_quote" ? "—" : checkoutMoney.format(order.net_cents / 100)}</dd>
          </div>
          <div>
            <dt>KDV</dt>
            <dd>{order.status === "awaiting_quote" ? "—" : checkoutMoney.format(order.vat_cents / 100)}</dd>
          </div>
          <div className={styles.total}>
            <dt>Toplam</dt>
            <dd>{order.status === "awaiting_quote" ? "Teklif bekleniyor" : checkoutMoney.format(order.gross_cents / 100)}</dd>
          </div>
          {order.transfer_confirmation ? (
            <>
              <div>
                <dt>Banka işlem referansı</dt>
                <dd>{order.transfer_confirmation.reference}</dd>
              </div>
              <div>
                <dt>Onay zamanı</dt>
                <dd>
                  {orderDate.format(
                    new Date(order.transfer_confirmation.confirmed_at),
                  )}
                </dd>
              </div>
            </>
          ) : null}
        </dl>
        {actions ? <div>{actions}</div> : null}
      </div>
    </article>
  );
}
