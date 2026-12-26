import type {
  Account,
  CheckoutOrder,
  QrWeddingCartItem,
  Wedding,
} from "./models";
import { isDigitalMemoryOrder } from "./checkout-order";
import { deadlines } from "./policy";
import { digitalMemoryOrganization } from "./qr-wedding-packages";
import {
  packageStorageLimit,
  resolvePackageSnapshot,
} from "./commercial-policy";

export function digitalMemoryWedding(
  order: CheckoutOrder,
  owner: Pick<Account, "id" | "role" | "partner_id" | "disabled">,
  now: string,
): Wedding {
  if (
    !isDigitalMemoryOrder(order) ||
    order.status !== "paid" ||
    order.payment_status !== "paid"
  )
    throw new Error(
      "Organizasyon için ödemesi onaylanmış bir Dijital Anı siparişi gerekli.",
    );
  if (
    owner.id !== order.user_id ||
    owner.disabled ||
    !["customer", "owner"].includes(owner.role)
  )
    throw new Error("Siparişin bağlı olduğu müşteri hesabı kullanılamıyor.");

  const items = order.cart_snapshot as QrWeddingCartItem[];
  const { organization, customer } = order;
  const matching = items.filter((item) => {
    const fields = digitalMemoryOrganization(item.personalization);
    return (
      fields.event_date === organization.event_date &&
      fields.event_type === organization.event_type
    );
  });
  const primary =
    matching.find(
      (item) =>
        digitalMemoryOrganization(item.personalization).title ===
        organization.title,
    ) ??
    matching[0] ??
    items[0];
  const { personalization, package_snapshot: pkg } = primary;
  const dates = deadlines(
    organization.event_date,
    pkg.upload_days,
    pkg.retention_months,
  );
  const opensAt = new Date(
    `${organization.event_date}T00:00:00+03:00`,
  ).toISOString();

  return {
    id: order.id,
    slug: `ani-${order.id}`,
    owner_id: owner.id,
    customer_account_id: owner.id,
    partner_id: owner.partner_id || "platform",
    title: organization.title,
    event_type: organization.event_type,
    wedding_date: organization.event_date,
    venue: organization.venue,
    bride_name:
      personalization.bride_name || personalization.participant_name || "",
    groom_name: personalization.groom_name || "",
    customer_name: customer.full_name,
    customer_email: customer.email,
    customer_phone: customer.phone,
    digital_memory: {
      order_id: order.id,
      items,
      primary_item_id: primary.id,
      // Preserve the existing upload service fallback for events without a legacy plan.
      storage_limit_bytes: packageStorageLimit(resolvePackageSnapshot()) ?? 0,
    },
    created_at: now,
    published_at: now,
    published_by: order.transfer_confirmation?.confirmed_by,
    commercial_status: "published",
    lifecycle_status: opensAt > now ? "upcoming" : "active",
    cover_images: [],
    logo_url: "",
    hero_message: personalization.resolved_copy || "",
    thank_you_message: "",
    upload_days: pkg.upload_days,
    trash_days: 7,
    uploads_open_at: opensAt,
    ...dates,
    upload_enabled: true,
    purged_at: null,
    photo_count: 0,
    video_count: 0,
    media_bytes: 0,
    reserved_upload_bytes: 0,
    trashed_photo_count: 0,
    trashed_video_count: 0,
    trashed_count: 0,
    trashed_bytes: 0,
  };
}
