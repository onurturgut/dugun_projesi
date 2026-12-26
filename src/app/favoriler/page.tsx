"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Heart, HeartOff } from "lucide-react";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import { useProductFavorites } from "@/components/marketing/useProductFavorites";
import { publicCatalogs, productSlug, type ProductCategory } from "@/lib/product-collections";
import styles from "./favoriler.module.css";

const categoryLabels: Record<string, string> = {
  "tum-urunler": "Tüm ürünler",
  "qr-wedding-paketleri": "Dijital Anı",
  "wedding-ekranlari": "Wedding ekranları",
  "dijital-davetiyeler": "Dijital davetiyeler",
  "loading-ekranlari": "Loading ekranları",
  "qr-kod-tasarimlari": "QR kod tasarımları",
  "fiziksel-davetiyeler": "Fiziksel davetiyeler",
  paketler: "Paketler",
};

function productName(category: string, slug: string) {
  const item = publicCatalogs[category as ProductCategory]?.items.find(
    (entry) => productSlug(entry.name) === slug,
  );
  if (item) return item.name;
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => `${part[0]?.toLocaleUpperCase("tr-TR")}${part.slice(1)}`)
    .join(" ");
}

export default function FavoritesPage() {
  const { query, guest, toggle, resume, pending, error } = useProductFavorites();
  const items = query.data ?? [];
  const started = useRef(false);

  useEffect(() => {
    if (!query.isSuccess || started.current) return;
    started.current = true;
    if (new URLSearchParams(window.location.search).get("resume") === "1") resume();
  }, [query.isSuccess, resume]);

  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main className={styles.main}>
        <header className={styles.heading}>
          <p>HESABIM</p>
          <h1>Favorilerim</h1>
          <span>Beğendiğiniz ShineQR ürünlerini burada saklayabilirsiniz.</span>
        </header>
        {error && started.current && new URLSearchParams(window.location.search).has("resume") ? (
          <button type="button" onClick={resume}>Favoriyi tekrar kaydet</button>
        ) : null}
        {query.isLoading || pending ? (
          <p className={styles.status}>Favoriler yükleniyor…</p>
        ) : guest ? (
          <section className={styles.empty}>
            <Heart />
            <h2>Favorilerinizi görmek için giriş yapın.</h2>
            <Link href={window.location.search.includes("resume=1")
              ? "/auth?returnTo=%2Ffavoriler%3Fresume%3D1"
              : "/auth?returnTo=%2Ffavoriler"}>Giriş yap</Link>
          </section>
        ) : query.isError ? (
          <section className={styles.empty}>
            <p role="alert">Favoriler yüklenemedi.</p>
            <button type="button" onClick={() => void query.refetch()}>Tekrar dene</button>
          </section>
        ) : items.length === 0 ? (
          <section className={styles.empty}>
            <Heart />
            <h2>Henüz favoriniz bulunmuyor.</h2>
            <p>
              Beğendiğiniz ürünlerdeki kalp ikonunu kullanarak listenizi
              oluşturun.
            </p>
            <Link href="/urunlerimiz">Ürünleri incele</Link>
          </section>
        ) : (
          <section className={styles.grid} aria-label="Favori ürünler">
            {items.map((item) => (
              <article key={item.id}>
                <div>
                  <small>
                    {categoryLabels[item.category] || item.category}
                  </small>
                  <h2>{productName(item.category, item.product_slug)}</h2>
                </div>
                <div className={styles.actions}>
                  <Link
                    href={`/urunlerimiz/${item.category}/${item.product_slug}`}
                  >
                    Ürünü görüntüle
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => toggle(item.category, item.product_slug)}
                  >
                    <HeartOff aria-hidden="true" /> Favoriden çıkar
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
