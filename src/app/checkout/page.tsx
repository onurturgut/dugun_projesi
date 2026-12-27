"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { referralStorageKey } from "@/lib/referral";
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
import type { CustomerInvitationDraft } from "@/lib/digital-invitation";
import { digitalMemoryOrganization, eventTypeLabel, eventTypes } from "@/lib/qr-wedding-packages";
import type { CartItem, CheckoutOrder, CheckoutPartnerReference } from "@/lib/models";
import styles from "./checkout.module.css";

type Summary = {
  items: CartItem[];
  invitation_draft?: CustomerInvitationDraft;
  existing_order?: Result | null;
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
    online_link?: { enabled: boolean };
  };
};
type Result = {
  online_payment_url?: string | null;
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
  const [referenceCode, setReferenceCode] = useState("");
  const [partnerReference, setPartnerReference] = useState<CheckoutPartnerReference | null>(null);
  const [referenceError, setReferenceError] = useState("");
  const [checkingReference, setCheckingReference] = useState(false);
  const [organizationSource, setOrganizationSource] = useState(0);

  const [method, setMethod] = useState<"bank_transfer" | "online_link">("bank_transfer");
  useEffect(() => {
    setReferenceCode(sessionStorage.getItem(referralStorageKey) || "");
    const orderId = new URLSearchParams(window.location.search).get("order");
    if (orderId) {
      api<Result>("/checkout/orders/" + encodeURIComponent(orderId))
        .then(setResult)
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Sipariş yüklenemedi."))
        .finally(() => setLoading(false));
      return;
    }
    api<Summary>(`/checkout/summary${window.location.search}`)
      .then((data) => {
        setSummary(data);
        if (data.existing_order) setResult(data.existing_order);
      })
      .catch((reason) => {
        if (reason instanceof ApiError && reason.status === 401) {
          const returnTo = `/checkout${window.location.search}`;
          window.location.replace(`/auth?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }
        setError(
          reason instanceof Error ? reason.message : "Ödeme özeti yüklenemedi.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const physical = summary?.items.find(item => item.product_category === "fiziksel-davetiyeler");
  const packageNames = useMemo(
    () =>
      summary?.items.flatMap((item) =>
        item.product_category === "qr-wedding-paketleri"
          ? [item.package_snapshot.name]
          : [],
      ) || [],
    [summary],
  );

  const organizations = useMemo(() => {
    const distinct = new Map<string, ReturnType<typeof digitalMemoryOrganization>>();
    for (const item of summary?.items ?? []) {
      if (item.product_category === "fiziksel-davetiyeler") {
        const p = item.personalization;
        const event = {
          title: [p.bride_name, p.groom_name].filter(Boolean).join(" & ") || p.child_name || item.product_snapshot.name,
          event_type: p.event_type,
          event_date: p.event_date,
        };
        distinct.set(item.id, event);
        continue;
      }
      const organization = digitalMemoryOrganization(item.personalization);
      distinct.set(JSON.stringify(organization), organization);
    }
    return Array.from(distinct.values());
  }, [summary]);
  const organization = organizations[organizationSource];

  useEffect(() => {
    const code = referenceCode.trim();
    const controller = new AbortController();
    setCheckingReference(Boolean(code));
    setReferenceError("");
    setPartnerReference(null);
    if (!code) return;
    const timer = window.setTimeout(() => {
      void api<CheckoutPartnerReference>("/checkout/partner-reference", {
        method: "POST",
        body: JSON.stringify({ code }),
        signal: controller.signal,
      }).then((reference) => {
        if (!controller.signal.aborted) setPartnerReference(reference);
      }).catch((reason) => {
        if (!controller.signal.aborted)
          setReferenceError(reason instanceof Error ? reason.message : "Davet kodu doğrulanamadı.");
      }).finally(() => {
        if (!controller.signal.aborted) setCheckingReference(false);
      });
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [referenceCode]);

  async function complete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || checkingReference) return;
    if (referenceCode.trim() && !partnerReference) {
      setReferenceError("Geçerli bir davet kodu girin veya alanı boş bırakın.");
      document.getElementById("checkout-partner-reference")?.focus();
      return;
    }
    const form = new FormData(event.currentTarget);
    idempotencyKey.current ||= window.crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      const response = await api<Result>("/checkout/orders", {
        method: "POST",
        body: JSON.stringify({
          idempotency_key: idempotencyKey.current,
          payment_method: method,
          ...(physical ? { physical_item_id: physical.id } :
            new URLSearchParams(window.location.search).get("memory") === "1" ? { memory_only: true } : {}),
          ...(partnerReference ? {
            partner_reference: {
              code: partnerReference.code,
              partner_id: partnerReference.partner_id,
            },
          } : {}),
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
          ...(summary?.invitation_draft ? {
            invitation_draft_id: summary.invitation_draft.id,
          } : { organization: {
            title: form.get("organization_title"),
            event_type: form.get("event_type"),
            event_date: form.get("event_date"),
            venue: form.get("venue"),
            city: form.get("city"),
            note: form.get("note"),
          } }),
          ...(physical ? { privacy_notice: form.get("privacy_notice") === "on" } : { consents: checkoutConsents(form) }),
        }),
      });
      sessionStorage.removeItem(referralStorageKey);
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
            <span data-active="true">{summary?.invitation_draft ? "1 Davetiye" : "1 Organizasyon"}</span>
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
                    <h2>{summary.invitation_draft ? "Dijital davetiye" : "Organizasyon bilgileri"}</h2>
                    <p>{summary.invitation_draft
                      ? "Ödeme onayından sonra davetiyenizi Taslaklarım’dan açabilirsiniz."
                      : physical ? "Fiziksel davetiye için teklif isteyin. Teklifi Siparişlerim’den inceleyebilirsiniz."
                      : "Satın alınan paket bu organizasyona bağlanacak."}</p>
                  </div>
                </div>
                <div className={styles.grid}>
                  {summary.invitation_draft ? <p className={styles.full}>
                    {summary.invitation_draft.content.bride_name} &amp; {summary.invitation_draft.content.groom_name}
                  </p> : <>
                  {organizations.length > 1 ? (
                    <label className={styles.full}>
                      Hangi etkinliğin bilgileri kullanılsın?
                      <select value={organizationSource} onChange={(event) => setOrganizationSource(Number(event.target.value))}>
                        {organizations.map((event, index) => (
                          <option key={index} value={index}>
                            {event.title} · {event.event_type} · {event.event_date}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  <label className={styles.full} key={`title-${organizationSource}`}>
                    Organizasyon adı
                    <input
                      name="organization_title"
                      defaultValue={organization?.title}
                      minLength={2}
                      maxLength={161}
                      required
                    />
                  </label>
                  <label key={`type-${organizationSource}`}>
                    Etkinlik türü
                    <select name="event_type" required defaultValue={organization?.event_type || ""}>
                      <option value="" disabled>
                        Seçin
                      </option>
                      {eventTypes.map((type) => <option key={type}>{eventTypeLabel(type)}</option>)}
                    </select>
                  </label>
                  <label key={`date-${organizationSource}`}>
                    Etkinlik tarihi
                    <input name="event_date" type="date" defaultValue={organization?.event_date} required />
                  </label>
                  <label>
                    Mekân <small>İsteğe bağlı</small>
                    <input name="venue" maxLength={160} defaultValue={physical?.personalization.venue} />
                  </label>
                  <label>
                    Şehir
                    <input name="city" minLength={2} maxLength={80} required />
                  </label>
                  <label className={styles.full}>
                    Sipariş notu <small>İsteğe bağlı</small>
                    <textarea name="note" maxLength={600} />
                  </label>
                  </>}
                  <div className={`${styles.full} ${styles.reference}`}>
                    <label htmlFor="checkout-partner-reference">
                      İşletme davet kodu <small>İsteğe bağlı</small>
                      <input
                        id="checkout-partner-reference"
                        value={referenceCode}
                        maxLength={40}
                        autoComplete="off"
                        disabled={busy}
                        aria-describedby="checkout-reference-help"
                        aria-invalid={Boolean(referenceError)}
                        onChange={(event) => {
                          sessionStorage.removeItem(referralStorageKey);
                          setReferenceCode(event.target.value);
                          setPartnerReference(null);
                          setReferenceError("");
                        }}
                      />
                    </label>
                    <p id="checkout-reference-help">
                      İşletmenizden aldığınız davet kodunu girin.
                    </p>
                    {checkingReference ? <p role="status">Davet kodu doğrulanıyor…</p> : null}
                    {referenceError ? <p role="alert">{referenceError}</p> : null}
                    {partnerReference ? <p role="status">Partner işletme · <strong>{partnerReference.partner_name}</strong></p> : null}
                  </div>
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
                    <p>{physical ? "Ödeme bilgileri, teklifi kabul ettiğinizde açılır." : "ShineQR toplam tutarı tek seferde tahsil eder."}</p>
                  </div>
                </div>
                <div className={styles.paymentMethods}>
                  <label data-active={method === "bank_transfer"}>
                    <input
                      type="radio"
                      name="payment_method"
                      value="bank_transfer"
                      checked={method === "bank_transfer"}
                      onChange={() => setMethod("bank_transfer")}
                    />
                    <Landmark />
                    <span>
                      <strong>Havale / EFT</strong>
                      <small>
                        {physical ? "Teklif onayından sonra havale / EFT ile ödeme." : "Siparişiniz ödeme bekliyor durumunda oluşturulur."}
                      </small>
                    </span>
                    {method === "bank_transfer" && <Check />}
                  </label>
                  <label data-active={method === "online_link"} data-disabled={!summary.payment_methods.online_link?.enabled}>
                    <input
                      type="radio"
                      name="payment_method"
                      value="online_link"
                      checked={method === "online_link"}
                      onChange={() => setMethod("online_link")}
                      disabled={!summary.payment_methods.online_link?.enabled}
                    />
                    <CreditCard />
                    <span>
                      <strong>Online ödeme</strong>
                      <small>{summary.payment_methods.online_link?.enabled ? physical ? "Teklifi kabul ettikten sonra ödeme bağlantısını açın." : "Siparişten sonra ödeme bağlantısını açın." : "Ödeme bağlantısı henüz etkin değil."}</small>
                    </span>
                    {method === "online_link" && <Check />}
                  </label>
                </div>
                <CheckoutConsents quoteRequest={Boolean(physical)} />
              </section>
            </div>
            <aside className={styles.summary}>
              <p>SİPARİŞ ÖZETİ</p>
              <h2>{summary.invitation_draft ? "Dijital davetiye" : physical ? "Fiziksel davetiye" : packageNames.join(", ")}</h2>
              {partnerReference ? <p>Partner işletme · {partnerReference.partner_name}</p> : null}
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
              {physical ? <p>Fiyat teklif ile belirlenecek.</p> : <div className={styles.totals}>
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
              </div>}
              <button type="submit" disabled={busy || checkingReference}>
                {busy ? (
                  <>
                    <LoaderCircle /> Sipariş oluşturuluyor…
                  </>
                ) : (
                  physical ? "Teklif iste" : method === "online_link" ? "Online ödemeye geç" : "Havale / EFT siparişini oluştur"
                )}
              </button>
              {!physical && <small>
                <ShieldCheck /> Fiyat ve paket hakları sipariş anında snapshot olarak korunur.
              </small>}
            </aside>
          </form>
        ) : null}
      </main>
    </div>
  );
}

function checkoutConsents(form: FormData) {
  return {
    preliminary_information: form.get("preliminary_information") === "on",
    distance_sales: form.get("distance_sales") === "on",
    privacy_notice: form.get("privacy_notice") === "on",
  };
}

function CheckoutConsents({ quoteRequest = false }: { quoteRequest?: boolean }) {
  return (
    <div className={styles.consents}>
      {!quoteRequest && <>
        <label>
          <input name="preliminary_information" type="checkbox" required />{" "}
          Sipariş özetini ve ön bilgilendirmeyi okudum.
        </label>
        <label>
          <input name="distance_sales" type="checkbox" required />{" "}
          <span>
            <Link href="/hukuki/mesafeli-satis" target="_blank">Mesafeli satış sözleşmesini</Link>{" "}
            kabul ediyorum.
          </span>
        </label>
      </>}
      <label>
        <input name="privacy_notice" type="checkbox" required />{" "}
        <span>
          <Link href="/hukuki/kvkk-aydinlatma" target="_blank">KVKK aydınlatma metnini</Link>{" "}
          okudum.
        </span>
      </label>
    </div>
  );
}

function CheckoutResult({ result: initial }: { result: Result }) {
  const [result, setResult] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const quote = result.order.status === "quote_ready";
  const waiting = result.order.status === "awaiting_quote";
  async function approveQuote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const consents = checkoutConsents(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      setResult(await api<Result>(`/checkout/orders/${result.order.id}/accept-quote`, {
        method: "POST",
        body: JSON.stringify({ gross_cents: result.order.gross_cents, consents }),
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Teklif onaylanamadı.");
    } finally {
      setBusy(false);
    }
  }
  const paid = result.order.payment_status === "paid";
  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main className={styles.result}>
        <div className={styles.resultIcon}>
          <Check />
        </div>
        <h1>{waiting ? "Teklif talebiniz alındı." : quote ? "Fiziksel davetiye teklifiniz hazır." : paid ? "Ödemeniz onaylandı." : result.order.status === "cancelled" ? "Sipariş iptal edildi." : "Ödemenizi bekliyoruz."}</h1>
        <span>
          Sipariş numaranız <strong>{result.order.order_number}</strong>.
          {paid ? " Hesabınızdan sonraki adıma geçebilirsiniz." : result.order.status === "awaiting_transfer" ? " Havale/EFT açıklamasına bu numarayı yazın." : ""}
        </span>
        {waiting && <p>Teklifinizi Siparişlerim’den takip edebilirsiniz.</p>}
        {quote && <form className={styles.card} onSubmit={approveQuote}>
          <h2>{result.order.organization.title}</h2>
          {result.order.cart_snapshot.map(item => item.product_category === "fiziksel-davetiyeler" &&
            <p key={item.id}>{item.product_snapshot.name} · {item.personalization.invitation_quantity} adet</p>)}
          <p>KDV dâhil toplam {money.format(result.order.gross_cents / 100)}</p>
          <p>{result.order.payment_method === "bank_transfer" ? "Havale / EFT" : "Online ödeme"}</p>
          <CheckoutConsents />
          {error && <p role="alert">{error}</p>}
          <button className="admin-button primary" type="submit" disabled={busy}>Teklifi kabul et</button>
        </form>}
        {!waiting && !quote && !paid && result.order.status !== "cancelled" ? <div className={styles.transfer}>
          <div>
            <small>Ödenecek tutar</small>
            <strong>{money.format(result.order.gross_cents / 100)}</strong>
          </div>
          {result.order.payment_method === "online_link" ? (
            result.online_payment_url ? <a href={result.online_payment_url} rel="noreferrer">Online ödemeyi aç</a> : <p>Ödeme bağlantısı için ShineQR desteğine ulaşın.</p>
          ) : result.bank_transfer.configured ? (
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
        </div> : null}
        <div className={styles.resultActions}>
          {waiting || quote ? <Link href="/admin/orders">Siparişlerim</Link> : result.order.invitation_draft_id
            ? <Link href="/admin/drafts">Taslaklarıma dön</Link>
            : <Link href="/admin">Hesabıma git</Link>}
          <Link href="/iletisim">Destek</Link>
        </div>
      </main>
    </div>
  );
}
