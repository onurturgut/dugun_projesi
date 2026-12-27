import type { CheckoutOrder, QrWeddingCartItem } from "./models";
import { archivedCatalogs, publicCatalogs } from "./product-collections";

const digitalMemoryCatalog = [
  ...publicCatalogs["qr-wedding-paketleri"].items,
  ...archivedCatalogs["qr-wedding-paketleri"].items,
];

export function isDigitalMemoryOrder(
  order: Pick<CheckoutOrder, "cart_snapshot" | "invitation_draft_id">,
) {
  return (
    !order.invitation_draft_id &&
    order.cart_snapshot.length > 0 &&
    order.cart_snapshot.every(
      (item) => item.product_category === "qr-wedding-paketleri",
    )
  );
}

export function digitalMemoryOrderLabels(item: QrWeddingCartItem) {
  const catalogItem = digitalMemoryCatalog.find(
    ({ collection }) =>
      collection === item.collection_id || collection === item.product_slug,
  );
  const orientation = item.personalization?.qr_orientation;
  return {
    product:
      item.product_name ||
      catalogItem?.name ||
      item.product_slug ||
      item.collection_id ||
      "Ürün adı kayıtlı değil",
    orientation:
      orientation === "horizontal"
        ? "Yatay"
        : orientation === "vertical"
          ? "Dikey"
          : "Kayıtlı değil",
  };
}

export const checkoutOrderStatusLabel: Record<CheckoutOrder["status"], string> =
  {
    awaiting_quote: "Teklif bekleniyor",
    quote_ready: "Teklif hazır",
    awaiting_transfer: "Havale bekleniyor",
    awaiting_online: "Online ödeme bekleniyor",
    awaiting_3d: "3D doğrulama bekleniyor",
    paid: "Ödeme tamamlandı",
    cancelled: "İptal edildi",
  };

export const pendingCheckoutTransfer = {
  status: "awaiting_transfer",
  payment_status: "pending",
  payment_method: "bank_transfer",
} as const;

export const pendingOnlinePayment = {
  status: "awaiting_online",
  payment_status: "pending",
  payment_method: "online_link",
} as const;

export function canConfirmCheckoutPayment(
  order: Pick<CheckoutOrder, keyof typeof pendingCheckoutTransfer>,
) {
  return (
    order.payment_status === "pending" &&
    ((order.status === pendingCheckoutTransfer.status && order.payment_method === pendingCheckoutTransfer.payment_method) ||
      (order.status === pendingOnlinePayment.status && order.payment_method === pendingOnlinePayment.payment_method))
  );
}
