"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Package, ShoppingBag, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { CartItem } from "@/lib/models";
import { digitalMemoryOrganization } from "@/lib/qr-wedding-packages";
import { digitalMemoryOrderLabels } from "@/lib/checkout-order";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import styles from "./sepet.module.css";

const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);

  async function load() {
    setLoading(true);
    setError("");
    setUnauthorized(false);
    try {
      const requestId = new URLSearchParams(window.location.search).get("resume");
      if (requestId) {
        const key = `shineqr:cart:${requestId}`;
        const body = sessionStorage.getItem(key);
        if (!body) throw new Error("Form bilgileri bulunamadı. Ürünü yeniden seçin.");
        await api("/cart", { method: "POST", body });
        window.history.replaceState(null, "", "/sepet");
        sessionStorage.removeItem(key);
      }
      setItems(await api<CartItem[]>("/cart"));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        setUnauthorized(true);
      else
        setError(reason instanceof Error ? reason.message : "Sepet yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load();
  }, []);
  async function remove(id: string) {
    await api(`/cart/${id}`, { method: "DELETE" });
    setItems((current) => current.filter((item) => item.id !== id));
  }
  const total = items.reduce(
    (sum, item) =>
      sum +
      (item.product_category === "qr-wedding-paketleri"
        ? item.package_snapshot.gross_cents
        : 0),
    0,
  );
  const hasQuoteOnlyItem = items.some(
    (item) => item.product_category === "fiziksel-davetiyeler",
  );
  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main>
        <header>
          <p>SEPETİM</p>
          <h1>Seçtiğiniz ürünler</h1>
          <span>
            Fiyatlı paketlerin kapsamı ve KDV dâhil tutarı snapshot olarak
            korunur. Teklifli fiziksel ürünler ayrıca belirtilir.
          </span>
        </header>
        {loading ? (
          <p>Sepet yükleniyor…</p>
        ) : unauthorized ? (
          <section className={styles.empty}>
            <ShoppingBag />
            <h2>Sepetinizi görmek için giriş yapın.</h2>
            <Link href={`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}>
              Giriş yap
            </Link>
          </section>
        ) : error ? (
          <section className={styles.empty}>
            <p role="alert">{error}</p>
            <button type="button" onClick={() => void load()}>Tekrar dene</button>
            <Link href="/sepet">Sepete dön</Link>
          </section>
        ) : items.length === 0 ? (
          <section className={styles.empty}>
            <ShoppingBag />
            <h2>Sepetiniz henüz boş.</h2>
            <Link href="/urunlerimiz">Paketleri incele</Link>
          </section>
        ) : (
          <div className={styles.layout}>
            <section className={styles.items}>
              {items.map((item) => (
                <article key={item.id}>
                  <div className={styles.icon}>
                    <Package />
                  </div>
                  <div>
                    <small>
                      {item.product_category === "qr-wedding-paketleri"
                        ? item.package_snapshot.name
                        : "Fiziksel Davetiye"}
                    </small>
                    <h2>
                      {item.product_category === "fiziksel-davetiyeler"
                        ? item.product_snapshot.name
                        : digitalMemoryOrderLabels(item).product}
                    </h2>
                    <p>
                      <CalendarDays />{" "}
                      {item.personalization.event_date
                        ? new Intl.DateTimeFormat("tr-TR").format(
                            new Date(
                              `${item.personalization.event_date}T12:00:00`,
                            ),
                          )
                        : "Tarih belirtilmedi"}{" "}
                      · {item.personalization.event_type}
                    </p>
                    {item.product_category === "qr-wedding-paketleri" ? (
                      <ul>
                        <li>{digitalMemoryOrganization(item.personalization).title}</li>
                        <li>
                          {item.package_snapshot.qr_quantity} QR kart ·{" "}
                          {digitalMemoryOrderLabels(item).orientation}
                        </li>
                        <li>
                          {item.package_snapshot.welcome_sign_quantity}{" "}
                          karşılama tabelası
                        </li>
                        <li>
                          {item.package_snapshot.upload_days} gün yükleme ·{" "}
                          {item.package_snapshot.retention_months} ay saklama
                        </li>
                        <li>Loading Page + Wedding Page + toplu indirme</li>
                        {item.personalization.resolved_copy ? (
                          <li>QR metni · {item.personalization.resolved_copy}</li>
                        ) : null}
                      </ul>
                    ) : (
                      <ul>
                        <li>
                          {[
                            item.personalization.bride_name,
                            item.personalization.groom_name,
                          ]
                            .filter(Boolean)
                            .join(" & ") || "Çift isimleri belirtilmedi"}
                        </li>
                        <li>
                          Gelin ailesi:{" "}
                          {[
                            item.personalization.bride_mother_name,
                            item.personalization.bride_father_name,
                          ]
                            .filter(Boolean)
                            .join(" & ") || "Belirtilmedi"}
                        </li>
                        <li>
                          Damat ailesi:{" "}
                          {[
                            item.personalization.groom_mother_name,
                            item.personalization.groom_father_name,
                          ]
                            .filter(Boolean)
                            .join(" & ") || "Belirtilmedi"}
                        </li>
                        <li>
                          {item.personalization.invitation_quantity
                            ? `${item.personalization.invitation_quantity} adet`
                            : "Adet belirtilmedi"}{" "}
                          ·{" "}
                          {item.personalization.invitation_print ||
                            "Baskı seçilmedi"}
                        </li>
                      </ul>
                    )}
                  </div>
                  <div className={styles.price}>
                    {item.product_category === "qr-wedding-paketleri" ? (
                      <>
                        <strong>
                          {money.format(
                            item.package_snapshot.gross_cents / 100,
                          )}
                        </strong>
                        <small>KDV dâhil</small>
                      </>
                    ) : (
                      <>
                        <strong>Teklif</strong>
                        <small>Fiyat kapsam sonrası belirlenir</small>
                      </>
                    )}
                    <button type="button" onClick={() => remove(item.id)}>
                      <Trash2 /> Kaldır
                    </button>
                  </div>
                </article>
              ))}
            </section>
            <aside>
              <span>Sepet toplamı</span>
              <strong>
                {total > 0 ? money.format(total / 100) : "Teklif bekleniyor"}
              </strong>
              <small>
                {hasQuoteOnlyItem
                  ? total > 0
                    ? "KDV dâhil tutar + teklifli ürün"
                    : "Fiziksel ürün fiyatı kapsam sonrası belirlenir"
                  : "KDV dâhil"}
              </small>
              {hasQuoteOnlyItem ? (
                <Link href="/iletisim">Teklif için iletişime geç</Link>
              ) : (
                <Link href="/checkout">Siparişi tamamla</Link>
              )}
              <p>Sepet kaydınız hesabınıza bağlıdır.</p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
