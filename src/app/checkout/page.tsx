"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Check,
  CreditCard,
  Landmark,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import { api, ApiError } from "@/lib/api";
import type { CartItem, CheckoutOrder } from "@/lib/models";
import styles from "./checkout.module.css";

type Summary = {
  items: CartItem[];
  pricing: {
    currency: "TRY";
    gross_cents: number;
    net_cents: number;
    vat_cents: number;
  };
  customer: { full_name: string; email: string; phone: string };
  blockers: { empty_cart: boolean; quote_only_items: boolean };
  payment_methods: {
    bank_transfer: { enabled: boolean };
    credit_card_3ds: { enabled: boolean; provider_ready: boolean };
  };
};
type Result = {
  order: CheckoutOrder;
  bank_transfer: {
    configured: boolean;
    iban: string | null;
    account_name: string | null;
  };
};

const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});

export default function CheckoutPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [billingType, setBillingType] = useState<"individual" | "business">(
    "individual",
  );
  const idempotencyKey = useRef<string>("");

  useEffect(() => {
    api<Summary>("/checkout/summary")
      .then(setSummary)
      .catch((reason) => {
        if (reason instanceof ApiError && reason.status === 401) {
          window.location.replace("/auth?returnTo=%2Fcheckout");
          return;
        }
        setError(
          reason instanceof Error ? reason.message : "Ödeme özeti yüklenemedi.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const packageNames = useMemo(
    () =>
      summary?.items.flatMap((item) =>
        item.product_category === "qr-wedding-paketleri"
          ? [item.package_snapshot.name]
          : [],
      ) || [],
    [summary],
  );

  async function complete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    idempotencyKey.current ||= window.crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      const response = await api<Result>("/checkout/orders", {
        method: "POST",
        body: JSON.stringify({
          idempotency_key: idempotencyKey.current,
          payment_method: "bank_transfer",
          customer: {
            full_name: form.get("full_name"),
            email: form.get("email"),
            phone: form.get("phone"),
            billing_type: billingType,
            billing_address: form.get("billing_address"),
            ...(billingType === "business"
              ? {
                  company_name: form.get("company_name"),
                  tax_number: form.get("tax_number"),
                  tax_office: form.get("tax_office"),
                }
              : {}),
          },
          organization: {
            title: form.get("organization_title"),
            event_type: form.get("event_type"),
            event_date: form.get("event_date"),
            venue: form.get("venue"),
            city: form.get("city"),
            note: form.get("note"),
          },
          consents: {
            preliminary_information:
              form.get("preliminary_information") === "on",
            distance_sales: form.get("distance_sales") === "on",
            privacy_notice: form.get("privacy_notice") === "on",
          },
        }),
      });
      setResult(response);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Sipariş tamamlanamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (result) return <CheckoutResult result={result} />;

  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main className={styles.main}>
        <header className={styles.heading}>
          <p>GÜVENLİ ÖDEME</p>
          <h1>Siparişinizi tamamlayın</h1>
          <div className={styles.steps}>
            <span data-active="true">1 Organizasyon</span>
            <span data-active="true">2 Fatura</span>
            <span data-active="true">3 Ödeme</span>
          </div>
        </header>
        {loading ? (
          <div className={styles.loading}>
            <LoaderCircle /> Ödeme bilgileri hazırlanıyor…
          </div>
        ) : null}
        {error ? (
          <div className={styles.error} role="alert">
            {error}
          </div>
        ) : null}
        {summary?.blockers.empty_cart ? (
          <section className={styles.blocker}>
            <h2>Sepetiniz boş.</h2>
            <Link href="/urunlerimiz">Ürünleri incele</Link>
          </section>
        ) : null}
        {summary?.blockers.quote_only_items ? (
          <section className={styles.blocker}>
            <h2>Sepetinizde teklif gerektiren ürün var.</h2>
            <p>
              Fiziksel davetiye fiyatı kapsam onayından sonra belirlenir. Sabit
              fiyatlı paketlerle aynı ödemede tamamlanamaz.
            </p>
            <Link href="/sepet">Sepete dön</Link>
          </section>
        ) : null}
        {summary &&
        !summary.blockers.empty_cart &&
        !summary.blockers.quote_only_items ? (
          <form className={styles.layout} onSubmit={complete}>
            <div className={styles.forms}>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>01</span>
                  <div>
                    <h2>Organizasyon bilgileri</h2>
                    <p>Satın alınan paket bu organizasyona bağlanacak.</p>
                  </div>
                </div>
                <div className={styles.grid}>
                  <label className={styles.full}>
                    Organizasyon adı
                    <input
                      name="organization_title"
                      minLength={2}
                      maxLength={160}
                      required
                    />
                  </label>
                  <label>
                    Etkinlik türü
                    <select name="event_type" required defaultValue="">
                      <option value="" disabled>
                        Seçin
                      </option>
                      <option>Düğün</option>
                      <option>Nişan</option>
                      <option>Kına</option>
                      <option>Sünnet</option>
                      <option>Özel etkinlik</option>
                    </select>
                  </label>
                  <label>
                    Etkinlik tarihi
                    <input name="event_date" type="date" required />
                  </label>
                  <label>
                    Mekân <small>İsteğe bağlı</small>
                    <input name="venue" maxLength={160} />
                  </label>
                  <label>
                    Şehir
                    <input name="city" minLength={2} maxLength={80} required />
                  </label>
                  <label className={styles.full}>
                    Sipariş notu <small>İsteğe bağlı</small>
                    <textarea name="note" maxLength={600} />
                  </label>
                </div>
              </section>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>02</span>
                  <div>
                    <h2>Müşteri ve fatura</h2>
                    <p>Fatura ve sipariş bildirimleri için kullanılacak.</p>
                  </div>
                </div>
                <div className={styles.typeChoice}>
                  <button
                    type="button"
                    data-active={billingType === "individual"}
                    onClick={() => setBillingType("individual")}
                  >
                    Bireysel
                  </button>
                  <button
                    type="button"
                    data-active={billingType === "business"}
                    onClick={() => setBillingType("business")}
                  >
                    <Building2 /> Kurumsal
                  </button>
                </div>
                <div className={styles.grid}>
                  <label>
                    Ad soyad
                    <input
                      name="full_name"
                      defaultValue={summary.customer.full_name}
                      minLength={2}
                      maxLength={120}
                      required
                    />
                  </label>
                  <label>
                    E-posta
                    <input
                      name="email"
                      type="email"
                      defaultValue={summary.customer.email}
                      required
                    />
                  </label>
                  <label>
                    Telefon
                    <input
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      pattern="0[0-9]{10}"
                      defaultValue={summary.customer.phone}
                      placeholder="05XXXXXXXXX"
                      required
                    />
                  </label>
                  <label className={styles.full}>
                    Fatura adresi
                    <textarea
                      name="billing_address"
                      minLength={10}
                      maxLength={600}
                      required
                    />
                  </label>
                  {billingType === "business" ? (
                    <>
                      <label className={styles.full}>
                        Şirket adı
                        <input
                          name="company_name"
                          minLength={2}
                          maxLength={160}
                          required
                        />
                      </label>
                      <label>
                        Vergi numarası
                        <input name="tax_number" maxLength={20} />
                      </label>
                      <label>
                        Vergi dairesi
                        <input name="tax_office" maxLength={120} />
                      </label>
                    </>
                  ) : null}
                </div>
              </section>
              <section className={styles.card}>
                <div className={styles.cardTitle}>
                  <span>03</span>
                  <div>
                    <h2>Ödeme yöntemi</h2>
                    <p>Kart bilgileri ShineQR tarafından saklanmaz.</p>
                  </div>
                </div>
                <div className={styles.paymentMethods}>
                  <label data-active="true">
                    <input
                      type="radio"
                      name="payment_method"
                      value="bank_transfer"
                      defaultChecked
                    />
                    <Landmark />
                    <span>
                      <strong>Havale / EFT</strong>
                      <small>
                        Siparişiniz ödeme bekliyor durumunda oluşturulur.
                      </small>
                    </span>
                    <Check />
                  </label>
                  <label data-disabled="true">
                    <input
                      type="radio"
                      name="payment_method"
                      value="credit_card_3ds"
                      disabled
                    />
                    <CreditCard />
                    <span>
                      <strong>Online ödeme — 3D Secure</strong>
                      <small>
                        Ödeme sağlayıcısı bağlandığında etkinleşecek.
                      </small>
                    </span>
                    <em>Yakında</em>
                  </label>
                </div>
                <div className={styles.consents}>
                  <label>
                    <input
                      name="preliminary_information"
                      type="checkbox"
                      required
                    />{" "}
                    Sipariş özetini ve ön bilgilendirmeyi okudum.
                  </label>
                  <label>
                    <input name="distance_sales" type="checkbox" required />{" "}
                    <span>
                      <Link href="/hukuki/mesafeli-satis" target="_blank">
                        Mesafeli satış sözleşmesini
                      </Link>{" "}
                      kabul ediyorum.
                    </span>
                  </label>
                  <label>
                    <input name="privacy_notice" type="checkbox" required />{" "}
                    <span>
                      <Link href="/hukuki/kvkk-aydinlatma" target="_blank">
                        KVKK aydınlatma metnini
                      </Link>{" "}
                      okudum.
                    </span>
                  </label>
                </div>
              </section>
            </div>
            <aside className={styles.summary}>
              <p>SİPARİŞ ÖZETİ</p>
              <h2>{packageNames.join(", ")}</h2>
              {summary.items.map((item) => (
                <div className={styles.line} key={item.id}>
                  <span>
                    {item.product_category === "qr-wedding-paketleri"
                      ? item.package_snapshot.name
                      : item.product_snapshot.name}
                  </span>
                  <strong>
                    {item.product_category === "qr-wedding-paketleri"
                      ? money.format(item.package_snapshot.gross_cents / 100)
                      : "Teklif"}
                  </strong>
                </div>
              ))}
              <div className={styles.totals}>
                <span>
                  Ara toplam{" "}
                  <b>{money.format(summary.pricing.net_cents / 100)}</b>
                </span>
                <span>
                  KDV <b>{money.format(summary.pricing.vat_cents / 100)}</b>
                </span>
                <strong>
                  Genel toplam{" "}
                  <b>{money.format(summary.pricing.gross_cents / 100)}</b>
                </strong>
              </div>
              <button type="submit" disabled={busy}>
                {busy ? (
                  <>
                    <LoaderCircle /> Sipariş oluşturuluyor…
                  </>
                ) : (
                  "Havale / EFT siparişini oluştur"
                )}
              </button>
              <small>
                <ShieldCheck /> Fiyat ve paket hakları sipariş anında snapshot
                olarak korunur.
              </small>
            </aside>
          </form>
        ) : null}
      </main>
    </div>
  );
}

function CheckoutResult({ result }: { result: Result }) {
  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main className={styles.result}>
        <div className={styles.resultIcon}>
          <Check />
        </div>
        <p>SİPARİŞ ALINDI</p>
        <h1>Ödemenizi bekliyoruz.</h1>
        <span>
          Sipariş numaranız <strong>{result.order.order_number}</strong>.
          Havale/EFT açıklamasına bu numarayı yazın.
        </span>
        <div className={styles.transfer}>
          <div>
            <small>Ödenecek tutar</small>
            <strong>{money.format(result.order.gross_cents / 100)}</strong>
          </div>
          {result.bank_transfer.configured ? (
            <>
              <div>
                <small>Hesap sahibi</small>
                <strong>{result.bank_transfer.account_name}</strong>
              </div>
              <div>
                <small>IBAN</small>
                <strong>{result.bank_transfer.iban}</strong>
              </div>
            </>
          ) : (
            <p>
              Banka hesabı bilgileri henüz yapılandırılmadı. Ödeme yapmadan önce
              ShineQR destek ekibiyle iletişime geçin.
            </p>
          )}
        </div>
        <div className={styles.resultActions}>
          <Link href="/admin">Hesabıma git</Link>
          <Link href="/iletisim">Destek</Link>
        </div>
      </main>
    </div>
  );
}
