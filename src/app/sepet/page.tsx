"use client";

import Link from "next/link";
import { useCart } from "@/components/marketing/useCart";
import { CalendarDays, Package, ShoppingBag, Trash2 } from "lucide-react";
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
  const { query, items, guest, total, hasQuoteOnlyItem, remove } = useCart({ resume: true });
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
        {query.isLoading ? (
          <p>Sepet yükleniyor…</p>
        ) : guest ? (
          <section className={styles.empty}>
            <ShoppingBag />
            <h2>Sepetinizi görmek için giriş yapın.</h2>
            <Link href={`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}>
              Giriş yap
            </Link>
          </section>
        ) : query.isError ? (
          <section className={styles.empty}>
            <p role="alert">{query.error.message}</p>
            <button type="button" onClick={() => void query.refetch()}>Tekrar dene</button>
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
            {remove.isError && <p role="alert">Ürün sepetten çıkarılamadı. Tekrar deneyin.</p>}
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
                    <button type="button" disabled={remove.isPending || query.isFetching} onClick={() => remove.mutate(item.id)}>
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
              {items.map(item => item.product_category === "fiziksel-davetiyeler" && (
                <Link key={item.id} href={`/checkout?physical=${item.id}`}>
                  {item.product_snapshot.name} için teklif iste
                </Link>
              ))}
              {items.some(item => item.product_category === "qr-wedding-paketleri") && (
                <Link href={hasQuoteOnlyItem ? "/checkout?memory=1" : "/checkout"}>
                  {hasQuoteOnlyItem ? "Dijital Anı siparişini tamamla" : "Siparişi tamamla"}
                </Link>
              )}
              <p>Sepet kaydınız hesabınıza bağlıdır.</p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
