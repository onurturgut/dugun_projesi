import type { QrWeddingCartItem } from "./models";

export const QR_WEDDING_CATALOG_VERSION = 1;
export const QR_WEDDING_VAT_RATE_BPS = 2000;

export const qrWeddingPackages = [
  {
    code: "essential",
    name: "Anı Paketi",
    gross_cents: 199_000,
    qr_quantity: 50,
    welcome_sign_quantity: 0,
    upload_days: 1,
    retention_months: 12,
  },
  {
    code: "celebration",
    name: "Kutlama Paketi",
    gross_cents: 299_000,
    qr_quantity: 70,
    welcome_sign_quantity: 1,
    upload_days: 7,
    retention_months: 12,
    featured: true,
  },
  {
    code: "signature",
    name: "İmza Paketi",
    gross_cents: 499_000,
    qr_quantity: 100,
    welcome_sign_quantity: 2,
    upload_days: 30,
    retention_months: 24,
  },
] as const;

export type QrWeddingPackageCode = (typeof qrWeddingPackages)[number]["code"];

export const qrWeddingPackage = (code: string) =>
  qrWeddingPackages.find((item) => item.code === code);

export const defaultQrCopy = [
  "QR kodu okutarak bu güzel güne ait fotoğraf ve videolarınızı bizimle paylaşın.",
  "Anılarımıza ortak olun; çektiğiniz kareleri QR kodu okutarak yükleyin.",
  "Bu özel günden yakaladığınız anları QR kodu okutarak albümümüze ekleyin.",
];

export const eventTypes = [
  "nişan",
  "düğün",
  "kına",
  "sünnet",
  "özel etkinlik",
] as const;

export function eventTypeLabel(type: string) {
  return type.charAt(0).toLocaleUpperCase("tr-TR") + type.slice(1);
}

export function digitalMemoryOrganization(
  form: QrWeddingCartItem["personalization"],
) {
  return {
    title:
      [form.bride_name?.trim(), form.groom_name?.trim()]
        .filter(Boolean)
        .join("&") ||
      form.participant_name?.trim() ||
      "",
    event_type: eventTypeLabel(form.event_type),
    event_date: form.event_date,
  };
}

export function packageSnapshot(code: QrWeddingPackageCode) {
  const item = qrWeddingPackage(code);
  if (!item) throw new Error("Paket bulunamadı.");
  return {
    catalog_version: QR_WEDDING_CATALOG_VERSION,
    code: item.code,
    name: item.name,
    currency: "TRY" as const,
    gross_cents: item.gross_cents,
    vat_rate_bps: QR_WEDDING_VAT_RATE_BPS,
    qr_quantity: item.qr_quantity,
    welcome_sign_quantity: item.welcome_sign_quantity,
    upload_days: item.upload_days,
    retention_months: item.retention_months,
    bulk_download: true as const,
    loading_page: true as const,
    wedding_page: true as const,
  };
}
