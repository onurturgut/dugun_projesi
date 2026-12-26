"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Info, ShoppingBag } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { CatalogItem } from "@/lib/product-collections";
import {
  eventTypes,
  eventTypeLabel,
  qrWeddingPackages,
  type QrWeddingPackageCode,
} from "@/lib/qr-wedding-packages";
import styles from "./qr-wedding-configurator.module.css";

type CopyOption = { id: string; text: string };

const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const packageGuidance: Record<
  QrWeddingPackageCode,
  { audience: string; description: string }
> = {
  essential: {
    audience: "100 kişiye kadar",
    description: "Küçük ve tek günlük etkinlikler için.",
  },
  celebration: {
    audience: "100–250 kişi",
    description: "Çoğu düğün için en dengeli seçim.",
  },
  signature: {
    audience: "250+ kişi",
    description: "Büyük organizasyonlar ve uzun paylaşım süresi için.",
  },
};

export function QrWeddingPackageConfigurator({
  item,
  packageCode: controlledPackageCode,
  onPackageCodeChange,
  hidePackagePicker = false,
}: {
  item: CatalogItem;
  packageCode?: QrWeddingPackageCode;
  onPackageCodeChange?: (code: QrWeddingPackageCode) => void;
  hidePackagePicker?: boolean;
}) {
  const router = useRouter();
  const [internalPackageCode, setInternalPackageCode] =
    useState<QrWeddingPackageCode>("celebration");
  const packageCode = controlledPackageCode ?? internalPackageCode;
  const setPackageCode = onPackageCodeChange ?? setInternalPackageCode;
  const [eventType, setEventType] =
    useState<(typeof eventTypes)[number]>("düğün");
  const [orientation, setOrientation] = useState<"horizontal" | "vertical">(
    "horizontal",
  );
  const [copyOptions, setCopyOptions] = useState<CopyOption[]>([]);
  const [copyMode, setCopyMode] = useState("automatic");
  const [customCopy, setCustomCopy] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<CopyOption[]>("/qr-copy-options")
      .then(setCopyOptions)
      .catch(() => setCopyOptions([]));
  }, []);

  const selected = useMemo(
    () => qrWeddingPackages.find((entry) => entry.code === packageCode)!,
    [packageCode],
  );
  const coupleEvent =
    eventType === "düğün" || eventType === "nişan" || eventType === "kına";

  async function submit(formData: FormData) {
    setPending(true);
    setError("");
    const requestId = crypto.randomUUID?.();
    const body = JSON.stringify({
      request_id: requestId,
      product_slug: item.collection,
      collection_id: item.collection,
      package_code: packageCode,
      qr_orientation: orientation,
      event_type: eventType,
      bride_name: coupleEvent
        ? String(formData.get("bride_name") || "")
        : undefined,
      groom_name: coupleEvent
        ? String(formData.get("groom_name") || "")
        : undefined,
      participant_name: coupleEvent
        ? undefined
        : String(formData.get("participant_name") || ""),
      event_date: String(formData.get("event_date") || ""),
      copy_option_id:
        copyMode !== "automatic" && copyMode !== "custom"
          ? copyMode
          : undefined,
      custom_copy: copyMode === "custom" ? customCopy : undefined,
    });
    try {
      await api("/cart", { method: "POST", body });
      router.push("/sepet");
      router.refresh();
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        try {
          if (!requestId) throw new Error("Güvenli bağlantı gerekli.");
          sessionStorage.setItem(`shineqr:cart:${requestId}`, body);
          const destination = `/sepet?resume=${requestId}`;
          router.push(`/auth?next=${encodeURIComponent(destination)}`);
        } catch {
          setError("Form bilgileri saklanamadı. Güvenli bağlantıyı ve tarayıcı depolama iznini kontrol edin.");
        }
        return;
      }
      setError(
        reason instanceof Error ? reason.message : "Ürün sepete eklenemedi.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.section} id="urun-deneyimi">
      {!hidePackagePicker ? (
        <>
          <ol className={styles.progress} aria-label="Sipariş adımları">
            <li data-complete="true">Tasarım</li>
            <li aria-current="step">Paket</li>
            <li>Bilgileriniz</li>
            <li>Sipariş özeti</li>
          </ol>
          <div className={styles.heading}>
            <p>2. ADIM · PAKETİNİZ</p>
            <h2>Davetli sayınıza göre kolayca seçin.</h2>
            <span>
              Kaç kişilik bir etkinlik planladığınızı düşünün; size en yakın
              paketi seçin. Tüm fiyatlar KDV dâhildir.
            </span>
          </div>
          <div
            className={styles.packages}
            role="radiogroup"
            aria-label="Paket seçimi"
          >
            {qrWeddingPackages.map((pkg) => (
              <button
                type="button"
                role="radio"
                aria-checked={packageCode === pkg.code}
                data-selected={packageCode === pkg.code || undefined}
                key={pkg.code}
                onClick={() => setPackageCode(pkg.code)}
              >
                {"featured" in pkg && pkg.featured ? (
                  <b>En çok tercih edilen</b>
                ) : null}
                <small>{pkg.name}</small>
                <p className={styles.audience}>
                  {packageGuidance[pkg.code].audience}
                </p>
                <p className={styles.packageDescription}>
                  {packageGuidance[pkg.code].description}
                </p>
                <strong>{money.format(pkg.gross_cents / 100)}</strong>
                <em>KDV dâhil</em>
                <ul>
                  <li>
                    <Check />
                    {pkg.qr_quantity} QR kart
                  </li>
                  <li>
                    <Check />
                    {pkg.upload_days === 1
                      ? "Etkinlik günü"
                      : `${pkg.upload_days} gün`}{" "}
                    yükleme
                  </li>
                  <li>
                    <Check />
                    {pkg.retention_months} ay saklama
                  </li>
                  <li>
                    <Check />
                    Toplu indirme
                  </li>
                  <li>
                    <Check />
                    Karşılama ekranı + dijital albüm
                  </li>
                  <li>
                    <Check />
                    {pkg.welcome_sign_quantity
                      ? `${pkg.welcome_sign_quantity} karşılama tabelası`
                      : "Karşılama tabelası yok"}
                  </li>
                </ul>
                <span>
                  {packageCode === pkg.code ? "Seçili paket" : "Bu paketi seç"}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (!pending) void submit(new FormData(event.currentTarget));
        }}
      >
        <div className={styles.formHeading}>
          <div>
            <p>3. ADIM · ETKİNLİK BİLGİLERİ</p>
            <h2>Siparişinizi hazırlayalım.</h2>
          </div>
          <strong>
            {selected.name}
            <span>{money.format(selected.gross_cents / 100)}</span>
          </strong>
        </div>
        <fieldset>
          <legend>1. QR kart yönü</legend>
          <div className={styles.segmented}>
            <label>
              <input
                type="radio"
                name="orientation"
                checked={orientation === "horizontal"}
                onChange={() => setOrientation("horizontal")}
              />
              Yatay
            </label>
            <label>
              <input
                type="radio"
                name="orientation"
                checked={orientation === "vertical"}
                onChange={() => setOrientation("vertical")}
              />
              Dikey
            </label>
          </div>
        </fieldset>
        <label>
          2. Organizasyon / etkinlik türü
          <select
            value={eventType}
            onChange={(event) =>
              setEventType(event.target.value as typeof eventType)
            }
          >
            {eventTypes.map((type) => (
              <option value={type} key={type}>
                {eventTypeLabel(type)}
              </option>
            ))}
          </select>
        </label>
        {coupleEvent ? (
          <div className={styles.twoColumns}>
            <label>
              3. Gelin adı
              <input name="bride_name" maxLength={80} required />
            </label>
            <label>
              Damat adı
              <input name="groom_name" maxLength={80} required />
            </label>
          </div>
        ) : (
          <label>
            3.{" "}
            {eventType === "sünnet"
              ? "Çocuğun adı soyadı"
              : "Etkinlik sahibi adı soyadı"}
            <input name="participant_name" maxLength={120} required />
          </label>
        )}
        <label>
          4. Organizasyon / etkinlik tarihi
          <input name="event_date" type="date" required />
        </label>
        <label>
          5. Kartların üzerinde hangi mesaj yazsın?
          <select
            value={copyMode}
            onChange={(event) => setCopyMode(event.target.value)}
          >
            <option value="automatic">
              ShineQR benim için uygun bir metin hazırlasın
            </option>
            {copyOptions.map((option) => (
              <option value={option.id} key={option.id}>
                {option.text}
              </option>
            ))}
            <option value="custom">Kendi metnimi yazacağım</option>
          </select>
        </label>
        {copyMode === "custom" ? (
          <label>
            Özel metin
            <textarea
              value={customCopy}
              onChange={(event) => setCustomCopy(event.target.value)}
              required
              maxLength={500}
              rows={4}
            />
          </label>
        ) : null}
        <p className={styles.note}>
          <Info />
          Bu bilgiler kaydedilir; QR baskılarınızın yanında Loading Page ve
          Wedding Page kişiselleştirmesinde de kullanılır.
        </p>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <button className={styles.submit} disabled={pending} type="submit">
          <ShoppingBag />
          {pending ? "Kaydediliyor…" : "Kaydet ve sepete ekle"}
        </button>
      </form>
    </section>
  );
}
